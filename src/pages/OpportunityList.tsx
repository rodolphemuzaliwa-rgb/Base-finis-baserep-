import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, orderBy, where, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../App';
import { Opportunity } from '../types';
import { PROVINCES, SECTORS, CATEGORIES } from '../constants';
import { 
  Search, 
  Filter, 
  Download, 
  Edit, 
  Trash2, 
  Plus, 
  ChevronRight,
  Eye,
  FileSpreadsheet,
  FileText as FileIcon,
  AlertTriangle
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import * as XLSX from 'xlsx';

import { handleFirestoreError, OperationType } from '../utils/firestoreErrorHandler';

export default function OpportunityList() {
  const { profile, isAdmin } = useAuth();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [filtered, setFiltered] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    province: '',
    sector: '',
    category: ''
  });
  const [opportunityToDelete, setOpportunityToDelete] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;

    let q;
    if (isAdmin) {
      q = query(collection(db, 'opportunities'), orderBy('createdAt', 'desc'));
    } else {
      q = query(
        collection(db, 'opportunities'), 
        where('authorUid', '==', profile.uid),
        orderBy('createdAt', 'desc')
      );
    }

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const data = querySnapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) } as Opportunity));
      setOpportunities(data);
      setFiltered(data);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching opportunities:", error);
      handleFirestoreError(error, OperationType.LIST, 'opportunities');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [profile, isAdmin]);

  useEffect(() => {
    let result = opportunities;
    
    if (searchTerm) {
      result = result.filter(o => 
        o.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        o.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        o.territory.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filters.province) result = result.filter(o => o.province === filters.province);
    if (filters.sector) result = result.filter(o => o.sector === filters.sector);
    if (filters.category) result = result.filter(o => o.category === filters.category);

    setFiltered(result);
  }, [searchTerm, filters, opportunities]);

  const confirmDelete = (id: string) => {
    setOpportunityToDelete(id);
  };

  const executeDelete = async () => {
    if (!opportunityToDelete) return;
    try {
      await deleteDoc(doc(db, 'opportunities', opportunityToDelete));
      setOpportunities(prev => prev.filter(o => o.id !== opportunityToDelete));
      setOpportunityToDelete(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `opportunities/${opportunityToDelete}`);
      setOpportunityToDelete(null);
    }
  };

  const exportToExcel = () => {
    const worksheet = XLSX.utils.json_to_sheet(filtered.map(o => ({
      Nom: o.name,
      Province: o.province,
      Territoire: o.territory,
      Secteur: o.sector,
      Catégorie: o.category,
      Description: o.description,
      'Niveau Exploitation': o.exploitationLevel,
      'Potentiel Marché': o.marketPotential,
      'Personnes Impliquées': o.peopleInvolved,
      'Création Emploi': o.jobCreation ? 'Oui' : 'Non',
      'Emplois Estimés': o.estimatedJobs,
      'Auteur': o.authorName,
      'Date': format(new Date(o.createdAt), 'dd/MM/yyyy')
    })));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Opportunités");
    XLSX.writeFile(workbook, `Opportunités_BR_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
  };

  const exportToCSV = () => {
    const worksheet = XLSX.utils.json_to_sheet(filtered);
    const csv = XLSX.utils.sheet_to_csv(worksheet);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `Opportunités_BR_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-stone-900">Opportunités Économiques</h1>
          <p className="text-stone-500">Gérez et analysez les opportunités collectées sur le terrain.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative inline-block group">
            <button className="bg-stone-900 text-white px-5 py-3 rounded-2xl font-semibold flex items-center gap-2 hover:bg-black transition-all">
              <Download size={20} />
              Exporter
            </button>
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-stone-100 hidden group-hover:block z-50 overflow-hidden">
              <button onClick={exportToExcel} className="w-full px-4 py-3 text-left hover:bg-stone-50 flex items-center gap-2 text-stone-700">
                <FileSpreadsheet size={18} className="text-emerald-600" /> Excel (.xlsx)
              </button>
              <button onClick={exportToCSV} className="w-full px-4 py-3 text-left hover:bg-stone-50 flex items-center gap-2 text-stone-700">
                <FileIcon size={18} className="text-blue-600" /> CSV (.csv)
              </button>
            </div>
          </div>
          <Link to="/opportunities/new" className="bg-red-700 text-white px-5 py-3 rounded-2xl font-semibold flex items-center gap-2 hover:bg-red-800 transition-all shadow-lg shadow-red-100">
            <Plus size={20} />
            Ajouter
          </Link>
        </div>
      </header>

      {/* Filters */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-stone-100 space-y-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" size={20} />
            <input 
              type="text"
              placeholder="Rechercher par nom, description, territoire..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-xl border border-stone-200 focus:border-red-500 focus:ring-2 focus:ring-red-100 outline-none transition-all"
            />
          </div>
          <div className="flex items-center gap-2 text-stone-500 font-medium px-2">
            <Filter size={20} />
            <span>Filtres:</span>
          </div>
          <select 
            value={filters.province}
            onChange={(e) => setFilters({...filters, province: e.target.value})}
            className="px-4 py-3 rounded-xl border border-stone-200 focus:border-red-500 outline-none bg-stone-50"
          >
            <option value="">Toutes les Provinces</option>
            {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <select 
            value={filters.sector}
            onChange={(e) => setFilters({...filters, sector: e.target.value})}
            className="px-4 py-3 rounded-xl border border-stone-200 focus:border-red-500 outline-none bg-stone-50"
          >
            <option value="">Tous les Secteurs</option>
            {SECTORS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl shadow-sm border border-stone-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-stone-50 text-stone-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4 font-semibold">Opportunité</th>
                <th className="px-6 py-4 font-semibold">Localisation</th>
                <th className="px-6 py-4 font-semibold">Secteur / Catégorie</th>
                <th className="px-6 py-4 font-semibold">Impact</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-red-600 mx-auto"></div>
                  </td>
                </tr>
              ) : filtered.map((opt) => (
                <tr key={opt.id} className="hover:bg-stone-50 transition-colors group">
                  <td className="px-6 py-4">
                    <p className="font-bold text-stone-900">{opt.name}</p>
                    <p className="text-xs text-stone-500 line-clamp-1">{opt.description}</p>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5 text-stone-600 text-sm">
                      <span className="font-medium">{opt.province}</span>
                      <ChevronRight size={12} className="text-stone-300" />
                      <span className="text-stone-400">{opt.territory}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-bold text-red-700">{opt.sector}</span>
                      <span className="text-[10px] text-stone-400 uppercase tracking-tighter">{opt.category}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1">
                      <span className="text-xs text-stone-600">{opt.exploitationLevel}</span>
                      {opt.jobCreation && (
                        <span className="text-[10px] font-bold text-emerald-600 uppercase">+{opt.estimatedJobs} emplois</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2 transition-opacity">
                      <Link 
                        to={`/opportunities/view/${opt.id}`}
                        className="p-2 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Visualiser"
                      >
                        <Eye size={18} />
                      </Link>
                      <Link 
                        to={`/opportunities/edit/${opt.id}`}
                        className="p-2 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Modifier"
                      >
                        <Edit size={18} />
                      </Link>
                      {isAdmin && (
                        <button 
                          onClick={() => confirmDelete(opt.id)}
                          className="p-2 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Supprimer"
                        >
                          <Trash2 size={18} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-20 text-center">
                    <div className="max-w-xs mx-auto text-stone-400">
                      <Search size={48} className="mx-auto mb-4 opacity-20" />
                      <p className="text-lg font-medium">Aucun résultat</p>
                      <p className="text-sm">Essayez de modifier vos filtres ou votre recherche.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {/* Delete Confirmation Modal */}
      {opportunityToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-stone-900">Supprimer l'opportunité</h3>
                  <p className="text-sm text-stone-500 mt-1">
                    Êtes-vous sûr de vouloir supprimer cette opportunité ? Cette action est irréversible.
                  </p>
                </div>
              </div>
              
              <div className="flex items-center justify-end gap-3 mt-8">
                <button
                  onClick={() => setOpportunityToDelete(null)}
                  className="px-4 py-2 text-sm font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors"
                >
                  Annuler
                </button>
                <button
                  onClick={executeDelete}
                  className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors shadow-sm"
                >
                  Oui, supprimer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
