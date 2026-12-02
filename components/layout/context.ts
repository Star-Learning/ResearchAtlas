'use client';
import {createContext,useContext} from 'react';import type {AtlasData,Entity} from '@/lib/types';
export type Values=Record<string,unknown>;
export interface Workspace {data:AtlasData;edit:(entity:Entity,id?:string,initial?:Values)=>void;paper:(id:string)=>void;refresh:()=>Promise<void>;message:(s:string)=>void;importPapers:()=>void;switchDomain:(id:string)=>void}
export const WorkspaceContext=createContext<Workspace|null>(null);
export function useWorkspace(){const ctx=useContext(WorkspaceContext);if(!ctx)throw new Error('Workspace data is unavailable');return ctx}
