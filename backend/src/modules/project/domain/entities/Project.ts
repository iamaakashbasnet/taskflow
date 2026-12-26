export class Project {
  constructor(
    readonly id: string,
    readonly name: string,
    readonly description: string | null,
    readonly createdById: string,
    readonly createdAt: Date,
    readonly updatedAt: Date,
    readonly deletedAt: Date | null,
  ) {}

  isDeleted(): boolean {
    return this.deletedAt !== null;
  }
}
