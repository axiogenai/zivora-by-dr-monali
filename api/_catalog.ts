export interface CatalogItem {
  id: string;
  name: string;
  volume: string;
  pricePaise: number;
}

export const PRODUCT_CATALOG: Record<string, CatalogItem> = {
  serum: {
    id: 'serum',
    name: 'Blemish Defense Serum',
    volume: '30 ml',
    pricePaise: 79900,
  },
  cream: {
    id: 'cream',
    name: 'Ceramide Barrier Cream',
    volume: '50 ml',
    pricePaise: 119900,
  },
  oil: {
    id: 'oil',
    name: 'Botanical Scalp Oil',
    volume: '100 ml',
    pricePaise: 89900,
  },
};
