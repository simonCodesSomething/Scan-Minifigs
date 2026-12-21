export interface Series {
  series_id: number;
  id: string;
  name: string;
  Set: string;
  release_year: number | null;
  release_order: number | null;
  total_figures: number | null;
  imageURL: string | null;
  group_image_url: string | null;
  accent_color: string | null;
  can_scan: boolean;
  status: string;
  web_overview?: string | null;
  web_collecting_tip?: string | null;
}

export interface Minifigure {
  id: string;
  seriesId: string;
  name: string | null;
  image: string | null;
  Set: string;
}

export interface MinifigureCode {
  id: number;
  minifigure_id: string | null;
  code: string | null;
  region: string | null;
}

export interface CatalogMinifigure extends Minifigure {
  canScan: boolean;
  codeCount: number;
}

export interface CatalogSeries extends Series {
  figures: CatalogMinifigure[];
  catalogedFigures: number;
  scannableFigures: number;
  uniqueCodes: number;
  coveragePercentage: number;
}

export interface CatalogMetadata {
  id: number;
  updated_at: string;
}
