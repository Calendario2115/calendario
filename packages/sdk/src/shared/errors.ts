export class DomainError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = new.target.name
  }
}

export class InvalidAmountError extends DomainError {
  constructor() {
    super('invalid_amount', 'Invalid amount')
  }
}

export class InvalidIdError extends DomainError {
  constructor() {
    super('invalid_id', 'Invalid identifier')
  }
}

export class ForbiddenError extends DomainError {
  constructor() {
    super('forbidden', 'Operation not allowed')
  }
}
