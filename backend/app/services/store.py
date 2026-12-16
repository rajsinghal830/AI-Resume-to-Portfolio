from dataclasses import dataclass
from threading import Lock
import uuid

from app.schemas.profile import Profile


@dataclass(frozen=True)
class StoredPortfolio:
    html: str
    profile: Profile
    filename: str


class PortfolioStore:
    """In-memory store for generated portfolios.

    A database is out of scope for this assessment; entries live for the
    lifetime of the API process (which is enough for preview + download).
    """

    def __init__(self) -> None:
        self._items: dict[str, StoredPortfolio] = {}
        self._lock = Lock()

    def put(self, html: str, profile: Profile, filename: str) -> str:
        portfolio_id = uuid.uuid4().hex
        with self._lock:
            self._items[portfolio_id] = StoredPortfolio(
                html=html, profile=profile, filename=filename
            )
        return portfolio_id

    def get(self, portfolio_id: str) -> StoredPortfolio | None:
        with self._lock:
            return self._items.get(portfolio_id)


store = PortfolioStore()
