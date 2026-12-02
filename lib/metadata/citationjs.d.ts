declare module '@citation-js/core' {
  export class Cite {
    constructor(input:string)
    data: {
      title?:string; author?:{given?:string;family?:string;literal?:string;'non-dropping-particle'?:string}[]
      issued?:{'date-parts':number[][]}; 'container-title'?:string; DOI?:string; URL?:string; abstract?:string; keyword?:string; type?:string
    }[]
  }
}
declare module '@citation-js/plugin-bibtex'

