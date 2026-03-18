import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Opportunity } from '../types';
import { 
  ArrowLeft, 
  MapPin, 
  Briefcase, 
  Sprout, 
  TrendingUp, 
  FileText,
  CheckCircle2,
  Calendar,
  User,
  Phone,
  Building2,
  Target,
  Users,
  AlertTriangle,
  Coins,
  Edit
} from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrorHandler';

export default function OpportunityView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      const fetchOpportunity = async () => {
        try {
          const docRef = doc(db, 'opportunities', id);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setOpportunity({ id: docSnap.id, ...docSnap.data() } as Opportunity);
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `opportunities/${id}`);
        } finally {
          setLoading(false);
        }
      };
      fetchOpportunity();
    }
  }, [id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-40 gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>
        <p className="text-stone-500 font-medium animate-pulse">Chargement des détails...</p>
      </div>
    );
  }

  if (!opportunity) {
    return (
      <div className="text-center py-20">
        <AlertTriangle size={64} className="mx-auto text-amber-500 mb-6" />
        <h2 className="text-2xl font-bold text-stone-900 mb-2">Opportunité introuvable</h2>
        <p className="text-stone-500 mb-8">Cette opportunité n'existe pas ou a été supprimée.</p>
        <Link to="/opportunities" className="bg-red-700 text-white px-8 py-3 rounded-2xl font-bold">
          Retour à la liste
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto pb-20">
      <div className="flex items-center justify-between mb-8">
        <button 
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-stone-500 hover:text-red-600 transition-colors font-medium"
        >
          <ArrowLeft size={20} />
          Retour
        </button>
        <Link 
          to={`/opportunities/edit/${opportunity.id}`}
          className="flex items-center gap-2 bg-stone-100 hover:bg-stone-200 text-stone-700 px-5 py-2.5 rounded-xl font-bold transition-all"
        >
          <Edit size={18} />
          Modifier
        </Link>
      </div>

      <div className="bg-white rounded-[3rem] shadow-2xl border border-stone-100 overflow-hidden">
        {/* Header Section */}
        <div className="bg-stone-900 p-10 md:p-16 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-red-600/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl"></div>
          <div className="relative z-10">
            <div className="flex flex-wrap items-center gap-3 mb-6">
              <span className="px-4 py-1.5 bg-red-700 text-white text-xs font-black uppercase tracking-widest rounded-full">
                {opportunity.category}
              </span>
              <span className="px-4 py-1.5 bg-white/10 backdrop-blur-md text-white text-xs font-bold uppercase tracking-widest rounded-full border border-white/10">
                {opportunity.sector}
              </span>
            </div>
            <h1 className="text-4xl md:text-6xl font-black mb-6 leading-tight tracking-tighter">
              {opportunity.name}
            </h1>
            <div className="flex flex-wrap items-center gap-8 text-stone-400">
              <div className="flex items-center gap-2">
                <MapPin size={20} className="text-red-500" />
                <span className="font-bold text-white">{opportunity.province}</span>
                <span className="opacity-50">/ {opportunity.territory}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar size={20} className="text-red-500" />
                <span>Enregistré le {format(new Date(opportunity.createdAt), 'dd MMMM yyyy', { locale: fr })}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-10 md:p-16 grid grid-cols-1 lg:grid-cols-3 gap-16">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-16">
            {/* Description Section */}
            <section>
              <ViewSectionHeader icon={<FileText />} title="Description du projet" />
              <div className="prose prose-stone max-w-none">
                <p className="text-xl text-stone-600 leading-relaxed whitespace-pre-wrap">
                  {opportunity.description}
                </p>
              </div>
            </section>

            {/* Resources & Products */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-stone-50 p-8 rounded-[2rem] border border-stone-100">
                <h3 className="text-sm font-black uppercase tracking-widest text-stone-400 mb-4 flex items-center gap-2">
                  <Building2 size={16} /> Ressources
                </h3>
                <p className="text-lg font-bold text-stone-800">{opportunity.resources || "Non spécifié"}</p>
              </div>
              <div className="bg-stone-50 p-8 rounded-[2rem] border border-stone-100">
                <h3 className="text-sm font-black uppercase tracking-widest text-stone-400 mb-4 flex items-center gap-2">
                  <Target size={16} /> Produits
                </h3>
                <p className="text-lg font-bold text-stone-800">{opportunity.products || "Non spécifié"}</p>
              </div>
            </div>

            {/* Agriculture Details if applicable */}
            {opportunity.sector === 'Agriculture' && opportunity.agricultureDetails && (
              <section className="bg-emerald-50/50 p-10 rounded-[2.5rem] border border-emerald-100">
                <ViewSectionHeader icon={<Sprout className="text-emerald-600" />} title="Détails Agricoles" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-y-8 gap-x-12">
                  <DetailItem label="Type de culture" value={opportunity.agricultureDetails.cultureType} />
                  <DetailItem label="Superficie" value={`${opportunity.agricultureDetails.area} Hectares`} />
                  <DetailItem label="Type de sol" value={opportunity.agricultureDetails.soilType} />
                  <DetailItem label="Accès à l'eau" value={opportunity.agricultureDetails.waterAccess} />
                  <DetailItem label="Période de culture" value={opportunity.agricultureDetails.culturePeriod} />
                  <DetailItem label="Accès aux marchés" value={opportunity.agricultureDetails.roadAccess} />
                  <DetailItem 
                    label="Coopérative" 
                    value={opportunity.agricultureDetails.cooperativeExists ? "Existe déjà" : "À créer"} 
                    highlight={opportunity.agricultureDetails.cooperativeExists}
                  />
                  <DetailItem label="Transformation locale" value={opportunity.agricultureDetails.localTransformation} />
                </div>
              </section>
            )}

            {/* Economic Potential */}
            <section>
              <ViewSectionHeader icon={<TrendingUp />} title="Potentiel Économique" />
              <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="flex flex-col gap-2">
                    <span className="text-sm font-bold text-stone-400 uppercase tracking-widest">Marché cible</span>
                    <span className="text-2xl font-black text-red-700">{opportunity.marketPotential}</span>
                  </div>
                  <div className="flex flex-col gap-2">
                    <span className="text-sm font-bold text-stone-400 uppercase tracking-widest">Personnes impliquées</span>
                    <span className="text-2xl font-black text-stone-900">{opportunity.peopleInvolved}</span>
                  </div>
                </div>
                
                <div className="space-y-6">
                  <div className="bg-amber-50/50 p-8 rounded-3xl border border-amber-100">
                    <h4 className="text-sm font-black text-amber-700 uppercase tracking-widest mb-3 flex items-center gap-2">
                      <AlertTriangle size={16} /> Difficultés identifiées
                    </h4>
                    <p className="text-stone-700 leading-relaxed">{opportunity.difficulties || "Aucune difficulté majeure signalée."}</p>
                  </div>
                  <div className="bg-blue-50/50 p-8 rounded-3xl border border-blue-100">
                    <h4 className="text-sm font-black text-blue-700 uppercase tracking-widest mb-3 flex items-center gap-2">
                      <Coins size={16} /> Besoins d'investissement
                    </h4>
                    <p className="text-stone-700 leading-relaxed">{opportunity.investmentNeeds || "Non spécifié."}</p>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Sidebar Info */}
          <div className="space-y-10">
            {/* Impact Card */}
            <div className="bg-red-700 p-8 rounded-[2.5rem] text-white shadow-2xl shadow-red-200">
              <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                <CheckCircle2 size={24} /> Impact Social
              </h3>
              <div className="space-y-6">
                <div>
                  <p className="text-red-200 text-xs font-black uppercase tracking-widest mb-1">Création d'emplois</p>
                  <p className="text-3xl font-black">{opportunity.jobCreation ? "OUI" : "NON"}</p>
                </div>
                {opportunity.jobCreation && (
                  <div>
                    <p className="text-red-200 text-xs font-black uppercase tracking-widest mb-1">Estimation</p>
                    <p className="text-4xl font-black">+{opportunity.estimatedJobs}</p>
                    <p className="text-red-100 text-sm opacity-80">postes directs</p>
                  </div>
                )}
                <div className="pt-6 border-t border-white/10">
                  <p className="text-red-200 text-xs font-black uppercase tracking-widest mb-1">Organisation</p>
                  <p className="text-xl font-bold">{opportunity.organizationType}</p>
                </div>
              </div>
            </div>

            {/* Author Info */}
            <div className="bg-stone-50 p-8 rounded-[2.5rem] border border-stone-100">
              <h3 className="text-sm font-black uppercase tracking-widest text-stone-400 mb-6">Rapporteur</h3>
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-red-700 shadow-sm border border-stone-100">
                    <User size={24} />
                  </div>
                  <div>
                    <p className="font-black text-stone-900">{opportunity.authorName}</p>
                    <p className="text-sm text-stone-500">{opportunity.authorFunction}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-stone-600">
                  <Phone size={18} className="text-stone-400" />
                  <span className="font-bold">{opportunity.authorPhone}</span>
                </div>
                <div className="flex items-center gap-4 text-stone-600">
                  <Building2 size={18} className="text-stone-400" />
                  <span className="font-bold">{opportunity.federation}</span>
                </div>
              </div>
            </div>

            {/* Observations */}
            {opportunity.observations && (
              <div className="p-8 border-2 border-dashed border-stone-200 rounded-[2.5rem]">
                <h3 className="text-sm font-black uppercase tracking-widest text-stone-400 mb-4">Observations</h3>
                <p className="text-stone-600 italic leading-relaxed">
                  "{opportunity.observations}"
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ViewSectionHeader({ icon, title }: { icon: React.ReactNode, title: string }) {
  return (
    <div className="flex items-center gap-4 mb-8">
      <div className="w-12 h-12 bg-red-50 text-red-700 rounded-2xl flex items-center justify-center">
        {React.cloneElement(icon as React.ReactElement, { size: 24 })}
      </div>
      <h2 className="text-2xl font-black text-stone-900 tracking-tight uppercase">{title}</h2>
    </div>
  );
}

function DetailItem({ label, value, highlight = false }: { label: string, value: string | number | undefined, highlight?: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-black text-stone-400 uppercase tracking-widest">{label}</span>
      <span className={`text-lg font-bold ${highlight ? 'text-emerald-700' : 'text-stone-800'}`}>
        {value || "—"}
      </span>
    </div>
  );
}
