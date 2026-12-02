'use client'

import { useState } from 'react'
import { FileUp, Search } from 'lucide-react'
import { useWorkspace } from '@/components/layout/context'
import { Modal } from '@/components/ui/dialog'
import { endpoint, human } from '@/lib/ui'
import type { Normalized } from '@/lib/metadata/formats'
import type { Paper } from '@/lib/types'
import { useLocale } from "@/components/shared/Language";

type Row = {normalized:Normalized;status?:string;reason?:string;original?:unknown}
type Summary = {imported:number;duplicate:number;skipped:number;failed:number}
const actions = ['imported','duplicate','skipped','failed'] as const
const identifiers = ['doi','arxivId','openAlexId','semanticScholarId'] as const
const clean = (s?:string|null) => s?.trim().toLowerCase()

function matchPaper(papers:Paper[],incoming:Normalized) {
  return papers.find(p => {
    const common=identifiers.filter(k=>p[k] && incoming[k])
    if(common.length)return common.every(k=>clean(p[k])===clean(incoming[k]))
    return clean(p.title)===clean(incoming.title)
  })
}
function missing(paper:Paper,row:Normalized) {
  return (Object.keys(row) as (keyof Normalized)[]).filter(k=>{
    const current=paper[k], value=row[k]
    return (current===null || current===undefined || current==='' || Array.isArray(current)&&!current.length)
      && value!==null && value!=='' && !(Array.isArray(value)&&!value.length)
  })
}
export default function Importer({close}:{close:()=>void}) {const { t } = useLocale();
  const {data,refresh}=useWorkspace()
  const [tab,setTab]=useState('File'),[format,setFormat]=useState('bibtex'),[text,setText]=useState('')
  const [provider,setProvider]=useState('crossref'),[mode,setMode]=useState('title'),[query,setQuery]=useState('')
  const [rows,setRows]=useState<Row[]>([]),[chosen,setChosen]=useState<number[]>([]),[preview,setPreview]=useState('')
  const [result,setResult]=useState<Summary|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('')
  const [enriched,setEnriched]=useState<Record<number,string[]>>({})
  function reset() {setPreview('');setRows([]);setChosen([]);setResult(null);setError('');setEnriched({})}
  async function run(action:'search'|'preview'|'commit') {
    setBusy(true);setError('')
    try {
      const body=action==='search'?{action,provider,mode,query}:action==='commit'?{action,previewId:preview,selectedIndices:chosen}
        :tab==='File'?{action,format,text,source:format.toUpperCase()+' upload'}:{action,source:provider,rows:rows.filter((_,i)=>chosen.includes(i))}
      const response=await endpoint('/api/import',{...body,domainId:data.domainId})
      if(action==='commit') {setResult(response);await refresh();return}
      const items:Row[]=response.rows||[]
      setRows(items);setChosen(items.flatMap((r,i)=>action==='search'||r.status==='READY'?[i]:[]));setPreview(response.previewId||'')
      if(!items.length)setError('No records found for this query.')
    }catch(e){setError((e as Error).message)}finally{setBusy(false)}
  }
  async function enrich(paperId:string,index:number) {
    setBusy(true);setError('')
    try {
      const outcome=await endpoint('/api/import',{action:'apply-enrichment',previewId:preview,domainId:data.domainId,paperId,index})
      setEnriched(old=>({...old,[index]:outcome.filled}));await refresh()
    }catch(e){setError((e as Error).message)}finally{setBusy(false)}
  }
  return <Modal title={t("Import literature")} close={close} wide>
    {result ? <>
      <div className="result-grid">{actions.map(k=><div key={k}><b>{result[k]}</b><small>{t(human(k))}</small></div>)}</div>
      <button className="btn primary" onClick={close}>{t("Done")}</button>
    </> : <>
      <div className="tabs">{['File','Literature search'].map(x=>
        <button key={x} aria-pressed={tab===x} disabled={busy} onClick={()=>{setTab(x);reset()}}>{t(x)}</button>)}</div>
      {!preview && (tab==='File' ? <>
        <div className="tools"><select aria-label={t("Import format")} value={format} onChange={e=>{setFormat(e.target.value);reset()}}>
          {['bibtex','ris','csv','json'].map(x=><option key={x}>{x}</option>)}
        </select><label className="file-picker"><FileUp size={16}/>{t("Choose file")}<input type="file" accept=".bib,.bibtex,.ris,.csv,.json,.txt" onChange={async e=>{
          const file=e.target.files?.[0];if(!file)return
          if(file.size>4*1024*1024){setError('Choose a file of 4 MiB or less.');return}
          reset();setFormat(({bib:'bibtex',bibtex:'bibtex',ris:'ris',csv:'csv',json:'json'} as Record<string,string>)[file.name.split('.').pop()?.toLowerCase()||'']||format)
          setText(await file.text())
        }}/></label></div>
        <label>{t("Bibliographic records")}<textarea rows={7} value={text} onChange={e=>setText(e.target.value)} placeholder={t("Paste bibliographic records or choose a file.")}/></label>
      </> : <>
        <div className="form-grid"><label>{t("Provider")}<select value={provider} disabled={busy} onChange={e=>{setProvider(e.target.value);reset()}}>
          <option value="crossref">Crossref</option><option value="openalex">OpenAlex</option>
        </select></label><label>{t("Search by")}<select value={mode} disabled={busy} onChange={e=>{setMode(e.target.value);reset()}}>
          {Object.entries({title:'Title',author:'Author',keyword:'Keyword',doi:'DOI',citations:'References by DOI',enrich:'Enrich by DOI'}).map(([value,label])=><option value={value} key={value}>{t(label)}</option>)}
        </select></label></div>
        <label>{['doi','citations','enrich'].includes(mode)?'DOI':t("Search query")}<input value={query} disabled={busy} onChange={e=>{setQuery(e.target.value);reset()}}/></label>
        <button className="btn" disabled={busy||!query.trim()} onClick={()=>run('search')}><Search size={15}/>{t("Search provider")}</button>
      </>)}
      {!!rows.length&&<div className="import-list">{rows.map((r,i)=>{
        const match=preview&&r.status==='DUPLICATE'?matchPaper(data.papers,r.normalized):undefined
        const fields=match?missing(match,r.normalized):[]
        return <div key={i} className="record-line"><label className="check"><input type="checkbox" checked={chosen.includes(i)}
          disabled={busy||!!preview&&r.status!=='READY'} onChange={e=>setChosen(e.target.checked?[...chosen,i]:chosen.filter(v=>v!==i))}/>
          <span>{r.normalized.title||t("Unrecognized record")}<small>{r.reason?t(r.reason):r.status?t(human(r.status)):r.normalized.publicationYear}</small></span></label>
          <details><summary>{t("Review metadata")}</summary><dl className="facts">
            {Object.entries(r.normalized).filter(([,v])=>v!==null&&v!==''&&!(Array.isArray(v)&&!v.length)).map(([key,v])=>
              <div key={key}><dt>{t(human(key.replace(/([A-Z])/g,' $1')))}</dt><dd>{Array.isArray(v)?v.join(', '):String(v)}</dd></div>)}
          </dl></details>
          {enriched[i] ? <small role="status">{t('Filled {fields}.',{fields:enriched[i].map(field=>t(human(field.replace(/([A-Z])/g,' $1')))).join(', ')||t('no additional fields')})}</small>
            :match && fields.length>0&&<button className="btn" disabled={busy} onClick={()=>enrich(match.id,i)}>
              {t('Fill missing fields ({count})',{count:fields.length})}</button>}
        </div>
      })}</div>}
      {error&&<div className="error" role="alert">{t(error)}</div>}
      <footer className="form-foot">{preview&&<button className="btn" disabled={busy} onClick={reset}>{t("Back")}</button>}
        <button className="btn primary" disabled={busy||(!preview&&tab==='File'&&!text.trim())||(!preview&&tab!=='File'&&!chosen.length)}
          onClick={()=>run(preview?'commit':'preview')}>{busy?t("Working…"):preview?t('Confirm import ({count})',{count:chosen.length}):t("Preview import")}</button>
      </footer>
    </>}
  </Modal>
}
