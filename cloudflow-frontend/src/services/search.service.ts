import { mockSearch } from "@/services/mock/searchMock";
import type { SearchActorContext, SearchPage, SearchParams } from "@/types/search.types";

export const searchService = {
  search(actor: SearchActorContext, params: SearchParams): SearchPage {
    return mockSearch(actor, params);
  },
};
