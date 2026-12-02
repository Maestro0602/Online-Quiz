export class QuestionInputDto {
  id?: string;
  prompt!: string;
  options!: string[];
  correct_option_index!: number;
  base_points?: number;
  time_limit_seconds?: number;
  code_snippet?: string;
  image_url?: string;
}

export class CreateQuizDto {
  title!: string;
  description?: string;
  instructor_id!: string;
  instructor_name?: string;
  is_published?: boolean;
  questions!: QuestionInputDto[];
}

export class UpdateQuizDto {
  title?: string;
  description?: string;
  is_published?: boolean;
  questions?: QuestionInputDto[];
}
