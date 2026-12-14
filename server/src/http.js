export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Returns the trimmed string, or rejects the request
export function text(value, label, { max, optional = false } = {}) {
  const result = typeof value === "string" ? value.trim() : "";
  if (!result && !optional) throw new HttpError(400, `${label} is required.`);
  if (result.length > max) throw new HttpError(400, `${label} is too long (${max} characters at most).`);
  return result;
}

export function requireUser(req, res, next) {
  if (!req.session.userId) throw new HttpError(401, "Please log in.");
  next();
}
