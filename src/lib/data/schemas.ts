/**
 * Versioned data contracts (Directive §18). These Zod schemas are the single source of truth
 * for every artifact written by the data pipeline and read by the application.
 * Bump SCHEMA_VERSION on any breaking change.
 */
import { z } from "zod";

export const SCHEMA_VERSION = "1.0.0";

export const DomainIdSchema = z.enum(["economy", "trade", "energy", "demographics", "technology", "environment"]);
export type DomainId = z.infer<typeof DomainIdSchema>;

export const ObservationStatusSchema = z.enum([
  "observed",
  "estimated",
  "modelled",
  "projected",
  "demonstration",
  "missing",
]);
export type ObservationStatus = z.infer<typeof ObservationStatusSchema>;

export const EntityKindSchema = z.enum(["country", "territory", "disputed", "aggregate"]);
export type EntityKind = z.infer<typeof EntityKindSchema>;

/** Country / territory / aggregate record. `id` is a stable internal identifier. */
export const EntitySchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  iso3: z.string().regex(/^[A-Z]{3}$/).nullable(),
  iso2: z.string().regex(/^[A-Z]{2}$/).nullable(),
  isoNumeric: z.string().regex(/^\d{3}$/).nullable(),
  name: z.string().min(1),
  officialName: z.string().nullable(),
  aliases: z.array(z.string()),
  kind: EntityKindSchema,
  region: z.string().nullable(),
  subregion: z.string().nullable(),
  unMember: z.boolean(),
  /** Representative point for camera targeting. NOT a capital; derived from geometry or registry. */
  anchor: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]).nullable(),
  areaKm2: z.number().nonnegative().nullable(),
  /** Natural Earth feature id(s) in the boundary artifact mapping to this entity. */
  geoFeatureIds: z.array(z.string()),
  notes: z.array(z.string()),
});
export type Entity = z.infer<typeof EntitySchema>;

export const SourceSchema = z.object({
  id: z.string(),
  organization: z.string(),
  dataset: z.string(),
  url: z.string().url(),
  license: z.string(),
  licenseUrl: z.string().url().nullable(),
  attribution: z.string(),
  accessMethod: z.string(),
  updateFrequency: z.string().nullable(),
  /** Status of the most recent acquisition attempt for this release. */
  acquisition: z.object({
    status: z.enum(["ingested", "blocked", "not-attempted", "failed"]),
    retrievedAt: z.string().nullable(),
    checksumSha256: z.string().nullable(),
    snapshotUrl: z.string().nullable(),
    detail: z.string(),
  }),
});
export type Source = z.infer<typeof SourceSchema>;

export const StatusRuleSchema = z.object({
  fromYear: z.number().int(),
  status: ObservationStatusSchema,
  note: z.string(),
});
export type StatusRule = z.infer<typeof StatusRuleSchema>;

export const IndicatorMetaSchema = z.object({
  id: z.string(),
  name: z.string(),
  shortName: z.string(),
  domain: DomainIdSchema,
  definition: z.string(),
  sourceDefinition: z.string().nullable(),
  unit: z.string(),
  unitShort: z.string(),
  precision: z.number().int().min(0).max(4),
  scale: z.enum(["linear", "log"]),
  palette: z.enum(["sequential", "diverging"]),
  divergingMidpoint: z.number().nullable(),
  sourceId: z.string(),
  sourceField: z.string(),
  sourceCitation: z.string(),
  transformation: z.string(),
  validRange: z.tuple([z.number(), z.number()]).nullable(),
  statusRules: z.array(StatusRuleSchema),
  comparability: z.array(z.string()),
  limitations: z.array(z.string()),
  perCapitaOf: z.string().nullable(),
  featured: z.boolean(),
});
export type IndicatorMeta = z.infer<typeof IndicatorMetaSchema>;

export const CoverageSchema = z.object({
  entities: z.number().int().nonnegative(),
  countries: z.number().int().nonnegative(),
  observations: z.number().int().nonnegative(),
  firstYear: z.number().int().nullable(),
  lastYear: z.number().int().nullable(),
  /** Number of countries with a value for each year (key = year). */
  countriesByYear: z.record(z.string(), z.number().int().nonnegative()),
});
export type Coverage = z.infer<typeof CoverageSchema>;

export const CatalogIndicatorSchema = IndicatorMetaSchema.extend({
  available: z.boolean(),
  coverage: CoverageSchema,
});
export type CatalogIndicator = z.infer<typeof CatalogIndicatorSchema>;

export const ReleaseSchema = z.object({
  schemaVersion: z.string(),
  releaseId: z.string(),
  builtAt: z.string(),
  yearRange: z.tuple([z.number().int(), z.number().int()]),
  counts: z.object({
    indicatorsRegistered: z.number().int(),
    indicatorsAvailable: z.number().int(),
    entities: z.number().int(),
    countriesWithData: z.number().int(),
    observations: z.number().int(),
    rejectedRows: z.number().int(),
    bilateralFlows: z.number().int(),
    memberships: z.number().int(),
  }),
  checksums: z.record(z.string(), z.string()),
});
export type Release = z.infer<typeof ReleaseSchema>;

export const CatalogSchema = z.object({
  release: ReleaseSchema,
  sources: z.array(SourceSchema),
  indicators: z.array(CatalogIndicatorSchema),
});
export type Catalog = z.infer<typeof CatalogSchema>;

/** Compact per-indicator artifact: values aligned to `years`; null = missing (never zero-filled). */
export const IndicatorSeriesArtifactSchema = z.object({
  schemaVersion: z.string(),
  releaseId: z.string(),
  indicatorId: z.string(),
  years: z.array(z.number().int()),
  series: z.record(z.string(), z.array(z.number().nullable())),
});
export type IndicatorSeriesArtifact = z.infer<typeof IndicatorSeriesArtifactSchema>;

export const CountryArtifactSchema = z.object({
  schemaVersion: z.string(),
  releaseId: z.string(),
  entityId: z.string(),
  years: z.array(z.number().int()),
  indicators: z.record(z.string(), z.array(z.number().nullable())),
});
export type CountryArtifact = z.infer<typeof CountryArtifactSchema>;

export const BilateralFlowSchema = z.object({
  reporter: z.string(),
  partner: z.string(),
  direction: z.enum(["export", "import"]),
  period: z.number().int(),
  classification: z.string(),
  commodityCode: z.string(),
  value: z.number().nonnegative().nullable(),
  currency: z.literal("USD"),
  valuation: z.enum(["FOB", "CIF", "unknown"]),
  sourceId: z.string(),
  status: ObservationStatusSchema,
});
export type BilateralFlow = z.infer<typeof BilateralFlowSchema>;

/** Published bilateral trade extract: reporter-side records only (no mirror merging). */
export const TradeFlowsArtifactSchema = z.object({
  schemaVersion: z.string(),
  releaseId: z.string(),
  period: z.number().int(),
  classification: z.string(),
  attribution: z.string(),
  reporters: z.array(z.string()),
  /** Reporter totals with all partners ("World"), as reported. */
  totals: z.record(z.string(), z.object({ export: z.number().nonnegative().nullable(), import: z.number().nonnegative().nullable() })),
  flows: z.array(BilateralFlowSchema),
});
export type TradeFlowsArtifact = z.infer<typeof TradeFlowsArtifactSchema>;

export const InstitutionSchema = z.object({
  id: z.string(),
  name: z.string(),
  shortName: z.string(),
  kind: z.enum(["economic-union", "trade-agreement", "intergovernmental-forum", "regional-organization", "commodity-organization"]),
  description: z.string(),
  sourceUrl: z.string().url(),
  reviewedAt: z.string(),
});
export type Institution = z.infer<typeof InstitutionSchema>;

export const MembershipSchema = z.object({
  institutionId: z.string(),
  entityId: z.string(),
  since: z.number().int(),
  until: z.number().int().nullable(),
  note: z.string().nullable(),
});
export type Membership = z.infer<typeof MembershipSchema>;

export const ScenarioDefinitionSchema = z.object({
  id: z.enum(["trade-exposure", "electricity-mix", "dependency-ratio"]),
  title: z.string(),
  formula: z.string(),
  mode: z.enum(["factual-baseline", "illustrative"]),
});
export type ScenarioDefinition = z.infer<typeof ScenarioDefinitionSchema>;
