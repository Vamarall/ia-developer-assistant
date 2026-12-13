/**
 * The project referenced by a new document does not exist (it was deleted
 * between the ownership check and the insert). It carries no HTTP meaning:
 * services decide how to expose it.
 */
export class ProjectNotFoundError extends Error {
  constructor() {
    super('The document project does not exist.');
    this.name = 'ProjectNotFoundError';
  }
}
