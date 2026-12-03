export type ID = string;
export interface Named { id:ID; name:string; description?:string|null; color?:string; domainId?:ID; updatedAt?:string }
export interface Domain extends Named {slug:string;visibility?:string}
export interface Direction extends Named {domainId:ID;parentId:ID|null;slug:string;sortOrder:number;color:string}
export interface Method extends Named {category?:string|null}
export interface Paper {
 id:ID;domainId:ID;title:string;shortTitle:string|null;abstract?:string|null;authors:string[];publicationYear:number|null;publicationDate:string|null;preprintDate:string|null;updatedAt:string;createdAt?:string;
 venue:string|null;doi:string|null;url:string|null;pdfUrl?:string|null;codeUrl?:string|null;arxivId?:string|null;openAlexId?:string|null;semanticScholarId?:string|null;keywords:string[];paperType?:string|null;citationCount?:number|null;
 metadataSource?:string;metadataVerifiedAt?:string|null;verificationStatus?:string;visibility?:string;directionIds:ID[];methodIds:ID[];datasetIds:ID[];tagIds:ID[];classifications?:{directionId:ID;classificationSource:string;confirmed:boolean}[]
}
export interface Relation {id:ID;sourcePaperId:ID;targetPaperId:ID;relationType:string;evidence?:string|null;evidenceSource?:string|null;deltaTag?:string|null;deltaTagZh?:string|null;confidence?:number|null;verificationStatus?:string;visibility?:string}
export interface Dataset extends Named {category?:string|null;modality?:string|null;resolution?:string|null;numberOfImages?:number|null;classes:string[];annotationType?:string|null;geographicCoverage?:string|null;url?:string|null;officialSource?:string|null;metadataSource?:string|null;verificationStatus?:string;paperIds?:ID[];paperUsage?:{paperId:ID;usage:string|null}[]}
export interface Benchmark extends Named {task?:string|null;evaluationProtocol?:string|null;metrics:string[];officialUrl?:string|null;datasetIds:ID[];paperIds:ID[]}
export interface Note {id:ID;title:string;body:string;paperId?:ID|null;kind:string;updatedAt:string}
export interface Idea {id:ID;title:string;body:string;status:string;paperIds:ID[];directionIds:ID[];methodIds:ID[];datasetIds:ID[];benchmarkIds:ID[];updatedAt:string}
export interface Snapshot {id:ID;name?:string;slug:string;version:number;active:boolean;updatedAt:string}
export interface AtlasData {
 user?:{id:string;name:string;email:string}|null;domainId:string;domains:Domain[];directions:Direction[];papers:Paper[];methods:Method[];relations:Relation[];datasets:Dataset[];benchmarks:Benchmark[];notes:Note[];ideas:Idea[];collections:(Named & {paperIds:ID[]})[];tags:Named[];snapshots:Snapshot[];imports:{id:ID;source:string;status:string;createdAt:string}[];name?:string;slug?:string;version?:number
}
export type Entity='domains'|'directions'|'papers'|'datasets'|'benchmarks'|'notes'|'ideas'|'collections'|'methods'|'tags';
