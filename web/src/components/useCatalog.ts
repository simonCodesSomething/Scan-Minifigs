import {useEffect,useState} from 'react';
import {fetchScannableCatalog} from '../services/catalog';
import type {CatalogSeries} from '../types/catalog';
export function useCatalog(){const [data,setData]=useState<CatalogSeries[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState<string|null>(null);useEffect(()=>{let active=true;fetchScannableCatalog().then(v=>{if(active)setData(v)}).catch(e=>{if(active)setError(e?.message??String(e))}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[]);return {data,loading,error};}
