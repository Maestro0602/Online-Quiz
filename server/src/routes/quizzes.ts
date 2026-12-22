import { Controller, Get, Post, Put, Delete, Param, Query, Body, Req, Res, HttpStatus, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { store } from '../data/store.js';
import { dbSaveQuiz, dbDeleteQuiz } from '../db/index.js';
import { CreatorAuthGuard } from '../guards/auth.guard.js';
import { JwtPayload, verifyJwt } from '../utils/jwt.js';
import { CreateQuizDto, QuestionInputDto, UpdateQuizDto } from '../modules/quizzes/quizzes.dto.js';
import { dtoPipe } from '../app.setup.js';
import { Quiz, Question } from '@quizchaos/shared';

type AuthRequest = Request & { user?: JwtPayload };

function getOptionalUser(req: Request): JwtPayload | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return verifyJwt(authHeader.slice(7).trim());
}

function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function sanitizeQuizForPublic(quiz: Quiz): Quiz {
  return {
    ...quiz,
    questions: quiz.questions.map(({ correct_option_index: _hidden, ...rest }) => rest as Question)
  };
}

function validateAndFormatQuestions(
  questions: QuestionInputDto[],
  quizId: string
): { error?: string; formatted?: Question[] } {
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    if (!q.prompt || !q.prompt.trim()) {
      return { error: `Question #${i + 1} must have a prompt` };
    }
    const validOptions = (q.options || []).filter(opt => opt && opt.trim() !== '');
    if (validOptions.length < 2) {
      return { error: `Question #${i + 1} must have at least 2 non-empty options` };
    }
    if (
      typeof q.correct_option_index !== 'number' ||
      q.correct_option_index < 0 ||
      q.correct_option_index >= validOptions.length
    ) {
      return { error: `Question #${i + 1} must have a valid correct option selected` };
    }
    const trimmedImageUrl = q.image_url ? String(q.image_url).trim() : '';
    if (trimmedImageUrl && !isSafeHttpUrl(trimmedImageUrl)) {
      return { error: `Question #${i + 1} image_url must be a valid http:// or https:// URL` };
    }
  }

  const formatted: Question[] = questions.map((q, idx) => {
    const trimmedImageUrl = q.image_url ? String(q.image_url).trim() : '';
    return {
      id: `q-${quizId}-${idx + 1}`,
      quiz_id: quizId,
      prompt: q.prompt.trim(),
      options: q.options.map(opt => opt.trim()),
      correct_option_index: Number(q.correct_option_index),
      base_points: Number(q.base_points) || 1000,
      time_limit_seconds: Number(q.time_limit_seconds) || 20,
      code_snippet: q.code_snippet && String(q.code_snippet).trim() ? String(q.code_snippet).trim() : undefined,
      image_url: trimmedImageUrl || undefined
    };
  });

  return { formatted };
}

@ApiTags('Quizzes')
@Controller('api/quizzes')
export class QuizzesController {
  @Get()
  @ApiOperation({ summary: 'List published quizzes (and caller-owned drafts)' })
  listQuizzes(@Req() req: Request, @Query('instructor_id') instructorId?: string) {
    const caller = getOptionalUser(req);
    let quizzes = Array.from(store.quizzes.values()).filter(
      q => q.is_published || (caller && q.instructor_id === caller.sub)
    );
    if (instructorId) {
      quizzes = quizzes.filter(q => q.instructor_id === instructorId);
    }
    return {
      quizzes: quizzes.map(q =>
        caller && q.instructor_id === caller.sub ? q : sanitizeQuizForPublic(q)
      )
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get quiz by ID (answer keys visible only to owner)' })
  getQuiz(@Req() req: Request, @Param('id') id: string, @Res() res: Response) {
    const quiz = store.quizzes.get(id);
    if (!quiz) {
      return res.status(HttpStatus.NOT_FOUND).json({ error: 'Quiz not found' });
    }
    const caller = getOptionalUser(req);
    const isOwner = !!caller && quiz.instructor_id === caller.sub;
    if (!quiz.is_published && !isOwner) {
      return res.status(HttpStatus.NOT_FOUND).json({ error: 'Quiz not found' });
    }
    return res.status(HttpStatus.OK).json({
      quiz: isOwner ? quiz : sanitizeQuizForPublic(quiz)
    });
  }

  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new quiz (instructor/teacher only)' })
  @UseGuards(CreatorAuthGuard)
  createQuiz(@Req() req: AuthRequest, @Body(dtoPipe(CreateQuizDto)) body: CreateQuizDto, @Res() res: Response) {
    const { title, description, is_published, questions } = body;
    const instructor_id = req.user?.sub;
    const instructor_name = req.user?.name || 'Instructor';

    if (!title || !title.trim()) {
      return res.status(HttpStatus.BAD_REQUEST).json({ error: 'Quiz title is required' });
    }

    if (!instructor_id) {
      return res.status(HttpStatus.UNAUTHORIZED).json({ error: 'Instructor authentication required' });
    }

    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(HttpStatus.BAD_REQUEST).json({ error: 'At least one question is required' });
    }

    const quizId = `quiz-${Date.now()}`;
    const result = validateAndFormatQuestions(questions, quizId);
    if (result.error || !result.formatted) {
      return res.status(HttpStatus.BAD_REQUEST).json({ error: result.error });
    }

    const newQuiz: Quiz = {
      id: quizId,
      instructor_id,
      instructor_name: instructor_name || 'Instructor',
      title: title.trim(),
      description: (description || '').trim(),
      is_published: !!is_published,
      questions: result.formatted,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    store.quizzes.set(quizId, newQuiz);
    void dbSaveQuiz(newQuiz);
    return res.status(HttpStatus.CREATED).json({ quiz: newQuiz });
  }

  @Put(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update an owned quiz (instructor/teacher only)' })
  @UseGuards(CreatorAuthGuard)
  updateQuiz(@Req() req: AuthRequest, @Param('id') quizId: string, @Body(dtoPipe(UpdateQuizDto)) body: UpdateQuizDto, @Res() res: Response) {
    const existing = store.quizzes.get(quizId);

    if (!existing) {
      return res.status(HttpStatus.NOT_FOUND).json({ error: 'Quiz not found' });
    }

    if (!req.user || existing.instructor_id !== req.user.sub) {
      return res.status(HttpStatus.FORBIDDEN).json({ error: 'You can only edit your own quizzes' });
    }

    const { title, description, is_published, questions } = body;

    if (title !== undefined && !title.trim()) {
      return res.status(HttpStatus.BAD_REQUEST).json({ error: 'Quiz title cannot be empty' });
    }

    let updatedQuestions = existing.questions;
    if (questions) {
      if (!Array.isArray(questions) || questions.length === 0) {
        return res.status(HttpStatus.BAD_REQUEST).json({ error: 'At least one question is required' });
      }
      const result = validateAndFormatQuestions(questions, quizId);
      if (result.error || !result.formatted) {
        return res.status(HttpStatus.BAD_REQUEST).json({ error: result.error });
      }
      updatedQuestions = result.formatted;
    }

    const updatedQuiz: Quiz = {
      ...existing,
      title: title !== undefined ? title.trim() : existing.title,
      description: description !== undefined ? description.trim() : existing.description,
      is_published: is_published !== undefined ? !!is_published : existing.is_published,
      questions: updatedQuestions,
      updated_at: new Date().toISOString()
    };

    store.quizzes.set(quizId, updatedQuiz);
    void dbSaveQuiz(updatedQuiz);
    return res.status(HttpStatus.OK).json({ quiz: updatedQuiz });
  }

  @Delete(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete an owned quiz (instructor/teacher only)' })
  @UseGuards(CreatorAuthGuard)
  deleteQuiz(@Req() req: AuthRequest, @Param('id') quizId: string, @Res() res: Response) {
    const existing = store.quizzes.get(quizId);
    if (!existing) {
      return res.status(HttpStatus.NOT_FOUND).json({ error: 'Quiz not found' });
    }
    if (!req.user || existing.instructor_id !== req.user.sub) {
      return res.status(HttpStatus.FORBIDDEN).json({ error: 'You can only delete your own quizzes' });
    }
    store.quizzes.delete(quizId);
    void dbDeleteQuiz(quizId);
    return res.status(HttpStatus.OK).json({ success: true, message: 'Quiz deleted' });
  }

  @Post(':id/publish')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toggle published status of an owned quiz' })
  @UseGuards(CreatorAuthGuard)
  togglePublish(@Req() req: AuthRequest, @Param('id') quizId: string, @Res() res: Response) {
    const quiz = store.quizzes.get(quizId);
    if (!quiz) {
      return res.status(HttpStatus.NOT_FOUND).json({ error: 'Quiz not found' });
    }
    if (!req.user || quiz.instructor_id !== req.user.sub) {
      return res.status(HttpStatus.FORBIDDEN).json({ error: 'You can only publish or unpublish your own quizzes' });
    }
    quiz.is_published = !quiz.is_published;
    quiz.updated_at = new Date().toISOString();
    void dbSaveQuiz(quiz);
    return res.status(HttpStatus.OK).json({ quiz });
  }
}
