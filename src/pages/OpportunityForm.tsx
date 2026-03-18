import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { doc, getDoc, setDoc, collection, addDoc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../App';
import { Opportunity, AgricultureDetails } from '../types';
import { PROVINCES, SECTORS, CATEGORIES, EXPLOITATION_LEVELS, MARKET_POTENTIALS, ORGANIZATION_TYPES } from '../constants';
import { 
  Save, 
  ArrowLeft, 
  Info, 
  MapPin, 
  Briefcase, 
  Sprout, 
  TrendingUp, 
  FileText,
  CheckCircle2,
  AlertCircle,
  Eye
} from 'lucide-react';

import { handleFirestoreError, OperationType } from '../utils/firestoreErrorHandler';

export default function OpportunityForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile, user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(!!id);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState<Partial<Opportunity>>({
    authorName: profile?.name || '',
    authorPhone: '',
    authorFunction: profile?.role === 'admin' ? 'Administrateur' : 'Fédéral',
    province: profile?.province || '',
    territory: '',
    federation: profile?.federation || '',
    name: '',
    category: 'Opportunité rapide',
    sector: 'Agriculture',
    description: '',
    resources: '',
    products: '',
    location: '',
    exploitationLevel: 'Non exploité',
    marketPotential: 'Local',
    peopleInvolved: 0,
    difficulties: '',
    investmentNeeds: '',
    jobCreation: false,
    estimatedJobs: 0,
    organizationType: 'Coopérative',
    observations: '',
    agricultureDetails: {
      cultureType: '',
      area: 0,
      soilType: '',
      waterAccess: '',
      culturePeriod: '',
      roadAccess: '',
      cooperativeExists: false,
      localTransformation: ''
    }
  });

  useEffect(() => {
    if (profile && !id) {
      setFormData(prev => ({
        ...prev,
        authorName: prev.authorName || profile.name || '',
        authorFunction: prev.authorFunction || (profile.role === 'admin' ? 'Administrateur' : 'Fédéral'),
        province: prev.province || profile.province || '',
        federation: prev.federation || profile.federation || '',
      }));
    }
  }, [profile, id]);

  useEffect(() => {
    if (id) {
      const fetchOpportunity = async () => {
        try {
          const docRef = doc(db, 'opportunities', id);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setFormData(docSnap.data() as Opportunity);
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `opportunities/${id}`);
        } finally {
          setFetching(false);
        }
      };
      fetchOpportunity();
    }
  }, [id]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const val = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;
    
    if (name.startsWith('agri.')) {
      const agriField = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        agricultureDetails: {
          ...prev.agricultureDetails!,
          [agriField]: val
        }
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: val }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.uid) {
      setError(`Votre profil n'est pas encore chargé pour le compte ${user?.email}. Veuillez patienter ou vous reconnecter.`);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = {
        ...formData,
        authorUid: profile.uid,
        createdAt: formData.createdAt || new Date().toISOString(),
      };

      let savedId = id;
      if (id) {
        await updateDoc(doc(db, 'opportunities', id), data);
      } else {
        const docRef = await addDoc(collection(db, 'opportunities'), data);
        savedId = docRef.id;
      }
      
      setSuccess(true);
      setTimeout(() => navigate(`/opportunities/view/${savedId}`), 2000);
    } catch (err: any) {
      console.error("Error saving opportunity:", err);
      if (err.message?.includes('permission-denied') || err.message?.includes('insufficient permissions')) {
        handleFirestoreError(err, id ? OperationType.UPDATE : OperationType.CREATE, 'opportunities');
      } else {
        setError("Une erreur est survenue lors de l'enregistrement. Veuillez vérifier tous les champs obligatoires.");
      }
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div></div>;
  }

  return (
    <div className="max-w-4xl mx-auto pb-20">
      <button 
        onClick={() => navigate(-1)}
        className="mb-6 flex items-center gap-2 text-stone-500 hover:text-red-600 transition-colors font-medium"
      >
        <ArrowLeft size={20} />
        Retour
      </button>

      <div className="bg-white rounded-[2.5rem] shadow-xl border border-stone-100 overflow-hidden">
        <div className="bg-red-700 p-8 md:p-12 text-white">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold mb-2">
                {id ? "Modifier l'Opportunité" : "Nouvelle Opportunité"}
              </h1>
              <p className="text-red-100 opacity-90">
                Remplissez le formulaire ci-dessous pour enregistrer une opportunité économique dans votre zone.
              </p>
            </div>
            {id && (
              <Link 
                to={`/opportunities/view/${id}`}
                className="bg-white/10 hover:bg-white/20 text-white px-5 py-2.5 rounded-xl font-bold transition-all border border-white/20 flex items-center gap-2 self-start md:self-center"
              >
                <Eye size={18} />
                Visualiser
              </Link>
            )}
          </div>
        </div>

        {success ? (
          <div className="p-20 text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-emerald-50 text-emerald-600 rounded-full mb-6">
              <CheckCircle2 size={48} />
            </div>
            <h2 className="text-2xl font-bold text-stone-900 mb-2">Enregistré avec succès !</h2>
            <p className="text-stone-500">Redirection vers la visualisation de l'opportunité...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-8 md:p-12 space-y-12">
            {error && (
              <div className="p-6 bg-red-50 border border-red-100 rounded-[1.5rem] flex items-start gap-4 text-red-700 animate-in fade-in slide-in-from-top-4">
                <AlertCircle className="shrink-0 w-6 h-6" />
                <div>
                  <p className="font-bold mb-1">Erreur d'enregistrement</p>
                  <p className="text-sm opacity-90">{error}</p>
                </div>
              </div>
            )}
            {/* SECTION 1: Informations du répondant */}
            <section>
              <SectionHeader icon={<Info />} title="Informations du répondant" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Input label="Nom et Prénom" name="authorName" value={formData.authorName} onChange={handleChange} required />
                <Input label="Fonction dans le parti" name="authorFunction" value={formData.authorFunction} onChange={handleChange} required />
                <Input label="Numéro de téléphone" name="authorPhone" value={formData.authorPhone} onChange={handleChange} required />
                <Select label="Province" name="province" value={formData.province} onChange={handleChange} options={PROVINCES} required />
                <Input label="Ville / Territoire / Commune" name="territory" value={formData.territory} onChange={handleChange} required />
                <Input label="Fédération" name="federation" value={formData.federation} onChange={handleChange} required />
              </div>
            </section>

            {/* SECTION 2: Identification de l’opportunité */}
            <section>
              <SectionHeader icon={<MapPin />} title="Identification de l’opportunité" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Input label="Nom de l’opportunité" name="name" value={formData.name} onChange={handleChange} required className="md:col-span-2" />
                <Select label="Catégorie" name="category" value={formData.category} onChange={handleChange} options={CATEGORIES} required />
                <Select label="Secteur économique" name="sector" value={formData.sector} onChange={handleChange} options={SECTORS} required />
              </div>
            </section>

            {/* SECTION 3: Description */}
            <section>
              <SectionHeader icon={<FileText />} title="Description de l’opportunité" />
              <div className="space-y-6">
                <Textarea label="Description détaillée" name="description" value={formData.description} onChange={handleChange} required />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input label="Ressources disponibles" name="resources" value={formData.resources} onChange={handleChange} />
                  <Input label="Produits concernés" name="products" value={formData.products} onChange={handleChange} />
                  <Input label="Localisation précise" name="location" value={formData.location} onChange={handleChange} />
                  <Select label="Niveau d’exploitation actuel" name="exploitationLevel" value={formData.exploitationLevel} onChange={handleChange} options={EXPLOITATION_LEVELS} />
                </div>
              </div>
            </section>

            {/* SECTION SPÉCIALE : OPPORTUNITÉS AGRICOLES */}
            {formData.sector === 'Agriculture' && (
              <section className="bg-emerald-50/50 p-8 rounded-3xl border border-emerald-100">
                <SectionHeader icon={<Sprout className="text-emerald-600" />} title="Détails Agricoles" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input label="Type de culture" name="agri.cultureType" value={formData.agricultureDetails?.cultureType} onChange={handleChange} placeholder="Maïs, manioc, riz..." />
                  <Input label="Superficie disponible (Ha)" name="agri.area" type="number" value={formData.agricultureDetails?.area} onChange={handleChange} />
                  <Input label="Type de sol" name="agri.soilType" value={formData.agricultureDetails?.soilType} onChange={handleChange} />
                  <Input label="Accès à l'eau" name="agri.waterAccess" value={formData.agricultureDetails?.waterAccess} onChange={handleChange} />
                  <Input label="Période de culture" name="agri.culturePeriod" value={formData.agricultureDetails?.culturePeriod} onChange={handleChange} />
                  <Input label="Accès aux routes/marchés" name="agri.roadAccess" value={formData.agricultureDetails?.roadAccess} onChange={handleChange} />
                  <div className="flex items-center gap-3 md:col-span-2">
                    <input 
                      type="checkbox" 
                      id="cooperativeExists" 
                      name="agri.cooperativeExists" 
                      checked={formData.agricultureDetails?.cooperativeExists} 
                      onChange={handleChange}
                      className="w-5 h-5 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <label htmlFor="cooperativeExists" className="text-stone-700 font-medium">Existence d’une coopérative agricole</label>
                  </div>
                  <Input label="Possibilité de transformation locale" name="agri.localTransformation" value={formData.agricultureDetails?.localTransformation} onChange={handleChange} className="md:col-span-2" />
                </div>
              </section>
            )}

            {/* SECTION 4: Potentiel économique */}
            <section>
              <SectionHeader icon={<TrendingUp />} title="Potentiel économique" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Select label="Marché potentiel" name="marketPotential" value={formData.marketPotential} onChange={handleChange} options={MARKET_POTENTIALS} />
                <Input label="Nombre de personnes impliquées" name="peopleInvolved" type="number" value={formData.peopleInvolved} onChange={handleChange} />
                <Textarea label="Principales difficultés" name="difficulties" value={formData.difficulties} onChange={handleChange} className="md:col-span-2" />
                <Textarea label="Besoins d’investissement" name="investmentNeeds" value={formData.investmentNeeds} onChange={handleChange} className="md:col-span-2" />
              </div>
            </section>

            {/* SECTION 5: Impact & Organisation */}
            <section>
              <SectionHeader icon={<CheckCircle2 />} title="Impact & Organisation" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex items-center gap-3">
                  <input 
                    type="checkbox" 
                    id="jobCreation" 
                    name="jobCreation" 
                    checked={formData.jobCreation} 
                    onChange={handleChange}
                    className="w-5 h-5 rounded border-stone-300 text-red-600 focus:ring-red-500"
                  />
                  <label htmlFor="jobCreation" className="text-stone-700 font-medium">Création d’emploi</label>
                </div>
                {formData.jobCreation && (
                  <Input label="Nombre estimé d'emplois" name="estimatedJobs" type="number" value={formData.estimatedJobs} onChange={handleChange} />
                )}
                <Select label="Type d’organisation" name="organizationType" value={formData.organizationType} onChange={handleChange} options={ORGANIZATION_TYPES} className="md:col-span-2" />
              </div>
            </section>

            <div className="pt-8 border-t border-stone-100">
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-red-700 hover:bg-red-800 text-white py-5 rounded-2xl font-bold text-lg flex items-center justify-center gap-3 shadow-lg shadow-red-200 transition-all active:scale-[0.98] disabled:opacity-50"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-white"></div>
                ) : (
                  <>
                    <Save size={24} />
                    {id ? "Mettre à jour" : "Enregistrer l'opportunité"}
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function SectionHeader({ icon, title }: { icon: React.ReactNode, title: string }) {
  return (
    <div className="flex items-center gap-3 mb-8 pb-2 border-b-2 border-stone-50">
      <div className="text-red-700">{icon}</div>
      <h2 className="text-xl font-bold text-stone-800 uppercase tracking-tight">{title}</h2>
    </div>
  );
}

function Input({ label, className = "", ...props }: any) {
  return (
    <div className={className}>
      <label className="block text-sm font-semibold text-stone-600 mb-2">{label}</label>
      <input 
        className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-500 focus:ring-2 focus:ring-red-200 outline-none transition-all bg-stone-50/50"
        {...props}
      />
    </div>
  );
}

function Select({ label, options, className = "", ...props }: any) {
  return (
    <div className={className}>
      <label className="block text-sm font-semibold text-stone-600 mb-2">{label}</label>
      <select 
        className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-500 focus:ring-2 focus:ring-red-200 outline-none transition-all bg-stone-50/50"
        {...props}
      >
        {options.map((opt: string) => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
    </div>
  );
}

function Textarea({ label, className = "", ...props }: any) {
  return (
    <div className={className}>
      <label className="block text-sm font-semibold text-stone-600 mb-2">{label}</label>
      <textarea 
        rows={4}
        className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-500 focus:ring-2 focus:ring-red-200 outline-none transition-all bg-stone-50/50"
        {...props}
      />
    </div>
  );
}
