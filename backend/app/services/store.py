from collections import OrderedDict
from dataclasses import dataclass
from threading import Lock
import uuid

from app.schemas.profile import Profile


@dataclass(frozen=True)
class StoredPortfolio:
    html: str
    profile: Profile
    filename: str
    template: str = "modern"
    accent: str = "teal"


class PortfolioStore:
    """Bounded in-memory store for generated portfolios.

    Entries live in-process for preview + download and evict the oldest item
    once capacity is reached so free-tier memory stays bounded.
    """

    def __init__(self, max_items: int = 200) -> None:
        self._max_items = max_items
        self._items: OrderedDict[str, StoredPortfolio] = OrderedDict()
        self._lock = Lock()

    def put(
        self,
        html: str,
        profile: Profile,
        filename: str,
        template: str = "modern",
        accent: str = "teal",
    ) -> str:
        portfolio_id = uuid.uuid4().hex
        with self._lock:
            self._items[portfolio_id] = StoredPortfolio(
                html=html,
                profile=profile,
                filename=filename,
                template=template,
                accent=accent,
            )
            while len(self._items) > self._max_items:
                self._items.popitem(last=False)
        return portfolio_id

    def get(self, portfolio_id: str) -> StoredPortfolio | None:
        with self._lock:
            return self._items.get(portfolio_id)


store = PortfolioStore()
