export class CreateSessionDto {
  quiz_id?: string;
  team_count?: number;
  host_user_id?: string;
}

export class JoinSessionDto {
  user_id?: string;
  user_name?: string;
  avatar?: string;
}
