import ExpectedError from './ExpectedError.js';

export class HttpError extends ExpectedError {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}
