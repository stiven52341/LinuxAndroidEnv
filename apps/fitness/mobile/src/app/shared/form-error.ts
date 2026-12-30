const UNEXPECTED_ERROR = 'Something went wrong and the changes were not saved';

/** Problem in the values typed by the user. The message is meant to be shown. */
export class InvalidInputError extends Error {}

/** Text to show in a form for an error. Unexpected errors are also logged. */
export function toFormError(error: unknown): string {
  if (error instanceof InvalidInputError) {
    return error.message;
  }
  console.error(error);
  return UNEXPECTED_ERROR;
}

/**
 * Returns the text without surrounding spaces.
 *
 * @throws InvalidInputError with the message if there is no text
 */
export function requireText(text: string, message: string): string {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new InvalidInputError(message);
  }
  return trimmed;
}
