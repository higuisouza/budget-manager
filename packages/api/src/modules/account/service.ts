import type { AccountRepository } from "./repository";

export class AccountService {
  constructor(private readonly repository: AccountRepository) {}

  async reset({ userId }: { userId: string }) {
    await this.repository.reset(userId);
  }
}
