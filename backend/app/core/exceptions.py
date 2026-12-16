class AppError(Exception):
    """Domain error that the API renders as a consistent JSON envelope."""

    def __init__(
        self,
        code: str,
        status_code: int,
        message: str,
        details: str | None = None,
    ) -> None:
        super().__init__(message)
        self.code = code
        self.status_code = status_code
        self.message = message
        self.details = details
