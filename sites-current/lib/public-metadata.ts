import type {Observation,SeriesDefinition} from './economics/types';

// Presentation/read contract only. The legacy registry remains an input and
// stored-edition compatibility contract; it does not attest a feed's vintage.
export const PUBLIC_METADATA_VERSION='brange-public-metadata-v2';
export const PUBLIC_METADATA_HEADER='X-Brange-Metadata-Version';
export const INDUSTRIAL_PRODUCTION_UNIT='index points';
export const INDUSTRIAL_PRODUCTION_VINTAGE_NOTE={
 en:'The Federal Reserve changed the official INDPRO reference base from 2017 = 100 to 2022 = 100 on 24 November 2026, with wider benchmark and seasonal revisions. A stored observation date or check timestamp does not independently establish its release vintage; levels from different vintages are not assumed comparable.',
 es:'La Reserva Federal cambió la base de referencia oficial de INDPRO de 2017 = 100 a 2022 = 100 el 24 de noviembre de 2026, con revisiones más amplias de referencia y desestacionalización. La fecha de una observación guardada o de su comprobación no acredita por sí sola su edición de origen; no se presupone que los niveles de distintas ediciones sean comparables.',
};
// The public catalogue describes statistical definitions, not an assurance of
// per-point provenance. Stored provider/vintage information stays untouched.
const overrides:Record<string,Partial<Pick<SeriesDefinition,'unit'|'producer'|'description'>>>={
 industrialProduction:{unit:INDUSTRIAL_PRODUCTION_UNIT,description:{
  en:`Seasonally adjusted industrial production index, expressed in index points. ${INDUSTRIAL_PRODUCTION_VINTAGE_NOTE.en}`,
  es:`Índice de producción industrial desestacionalizado, expresado en puntos de índice. ${INDUSTRIAL_PRODUCTION_VINTAGE_NOTE.es}`,
 }},
 debtToGdp:{producer:'Federal Reserve Bank of St. Louis (constructed series)',description:{
  en:'Federal debt outstanding at quarter end divided by nominal GDP at a seasonally adjusted annual rate, multiplied by 100. The St. Louis Fed constructs the published ratio; it is not debt divided by a single quarter’s unannualized output.',
  es:'Deuda federal en circulación al cierre del trimestre dividida por el PIB nominal desestacionalizado a tasa anual, multiplicada por 100. La Reserva Federal de St. Louis construye esta serie; no es la deuda dividida por la producción de un solo trimestre sin anualizar.',
 }},
 oil:{description:{
  en:'Cushing WTI daily spot price, not a futures contract. The source URL is the series catalogue, not an independently proven delivery path for each historical point; a validated EIA alternative may be used for an equivalent observation.',
  es:'Precio spot diario del WTI en Cushing, no un contrato de futuros. El enlace de fuente corresponde al catálogo de la serie, no acredita por separado el canal de obtención de cada punto histórico; se puede utilizar una alternativa EIA validada para una observación equivalente.',
 }},
 realGdpGrowth:{description:{
  en:'Change from the previous quarter in real GDP at a seasonally adjusted annual rate (not year-on-year growth or the unannualized quarterly change).',
  es:'Variación del PIB real respecto al trimestre anterior a tasa anual desestacionalizada (no es crecimiento interanual ni variación trimestral sin anualizar).',
 }},
 manufacturingSurvey:{description:{
  en:'Chicago Fed regional diffusion survey of manufacturing activity relative to respondents’ own long-run average. Zero represents average growth, not zero output growth; it is not the national ISM Manufacturing PMI. BrangeCycle’s ±10 labels are model conventions, not official PMI thresholds.',
  es:'Encuesta regional de difusión de la Fed de Chicago sobre actividad manufacturera respecto a la media de largo plazo de los encuestados. Cero representa crecimiento medio, no crecimiento nulo de la producción; no es el PMI manufacturero nacional del ISM. Los umbrales ±10 son convenciones de BrangeCycle, no umbrales oficiales del PMI.',
 }},
};
export function publicSeriesDefinition(d:SeriesDefinition):SeriesDefinition{
 const override=Object.hasOwn(overrides,d.key)?overrides[d.key]:undefined;
 return override?{...d,...override,description:{...override.description!}}:d;
}
export function publicObservationMetadata(key:string,o:Observation):Observation;
export function publicObservationMetadata(key:string,o:Observation|undefined):Observation|undefined;
export function publicObservationMetadata(key:string,o:Observation|null|undefined):Observation|null|undefined;
export function publicObservationMetadata(key:string,o:Observation|null|undefined):Observation|null|undefined{
 if(o==null)return o;
 // The persisted unit was stamped from the legacy registry, not established
 // by verified release-vintage metadata. Never rewrite storage or infer 2022
 // from a point date, a later check, or a retained last-known-good observation.
 const copy=structuredClone(o);
 if(key==='industrialProduction')copy.unit=INDUSTRIAL_PRODUCTION_UNIT;
 return copy;
}
export function withPublicMetadataVersion(response:Response){
 response.headers.set(PUBLIC_METADATA_HEADER,PUBLIC_METADATA_VERSION);
 return response;
}
