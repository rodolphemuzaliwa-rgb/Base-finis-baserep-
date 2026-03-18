import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, orderBy, limit, where } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../App';
import { Opportunity } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend 
} from 'recharts';
import { 
  TrendingUp, 
  MapPin, 
  Briefcase, 
  Sprout, 
  Clock,
  ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function Dashboard() {
  const { profile, isAdmin } = useAuth();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        let q;
        if (isAdmin) {
          q = query(collection(db, 'opportunities'), orderBy('createdAt', 'desc'));
        } else {
          q = query(
            collection(db, 'opportunities'), 
            where('authorUid', '==', profile?.uid),
            orderBy('createdAt', 'desc')
          );
        }
        const querySnapshot = await getDocs(q);
        const data = querySnapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) } as Opportunity));
        setOpportunities(data);
      } catch (error) {
        console.error("Error fetching opportunities:", error);
      } finally {
        setLoading(false);
      }
    };

    if (profile) fetchData();
  }, [profile, isAdmin]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-red-600"></div>
      </div>
    );
  }

  // Stats for Admin
  const totalOpportunities = opportunities.length;
  const agriOpportunities = opportunities.filter(o => o.sector === 'Agriculture').length;
  
  const provinceData = Object.entries(
    opportunities.reduce((acc: any, curr) => {
      acc[curr.province] = (acc[curr.province] || 0) + 1;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value }));

  const sectorData = Object.entries(
    opportunities.reduce((acc: any, curr) => {
      acc[curr.sector] = (acc[curr.sector] || 0) + 1;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value }));

  const COLORS = ['#b91c1c', '#dc2626', '#ef4444', '#f87171', '#fca5a5', '#fee2e2'];

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-stone-900">Tableau de Bord</h1>
        <p className="text-stone-500">
          {isAdmin 
            ? "Vue d'ensemble nationale des opportunités économiques." 
            : `Bienvenue, Fédéral de la province de ${profile?.province}.`}
        </p>
      </header>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Opportunités" 
          value={totalOpportunities} 
          icon={<TrendingUp className="text-red-600" />} 
          color="bg-red-50"
        />
        <StatCard 
          title="Secteur Agricole" 
          value={agriOpportunities} 
          icon={<Sprout className="text-emerald-600" />} 
          color="bg-emerald-50"
        />
        <StatCard 
          title="Provinces Actives" 
          value={provinceData.length} 
          icon={<MapPin className="text-blue-600" />} 
          color="bg-blue-50"
        />
        <StatCard 
          title="Secteurs Identifiés" 
          value={sectorData.length} 
          icon={<Briefcase className="text-amber-600" />} 
          color="bg-amber-50"
        />
      </div>

      {isAdmin && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Province Chart */}
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-stone-100">
            <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
              <MapPin size={20} className="text-red-600" />
              Répartition par Province
            </h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={provinceData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="value" fill="#b91c1c" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Sector Chart */}
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-stone-100">
            <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
              <Briefcase size={20} className="text-red-600" />
              Secteurs Économiques
            </h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sectorData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {sectorData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend verticalAlign="bottom" height={36}/>
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Recent Opportunities */}
      <div className="bg-white rounded-3xl shadow-sm border border-stone-100 overflow-hidden">
        <div className="p-6 border-b border-stone-100 flex items-center justify-between">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <Clock size={20} className="text-red-600" />
            Dernières Opportunités
          </h3>
          <Link to="/opportunities" className="text-red-600 text-sm font-semibold hover:underline flex items-center gap-1">
            Voir tout <ArrowRight size={16} />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-stone-50 text-stone-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4 font-semibold">Nom</th>
                <th className="px-6 py-4 font-semibold">Province</th>
                <th className="px-6 py-4 font-semibold">Secteur</th>
                <th className="px-6 py-4 font-semibold">Date</th>
                <th className="px-6 py-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {opportunities.slice(0, 5).map((opt) => (
                <tr key={opt.id} className="hover:bg-stone-50 transition-colors">
                  <td className="px-6 py-4 font-medium text-stone-900">{opt.name}</td>
                  <td className="px-6 py-4 text-stone-600">{opt.province}</td>
                  <td className="px-6 py-4">
                    <span className="px-3 py-1 bg-red-50 text-red-700 rounded-full text-xs font-medium">
                      {opt.sector}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-stone-500 text-sm">
                    {format(new Date(opt.createdAt), 'dd MMM yyyy', { locale: fr })}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Link 
                      to={`/opportunities/view/${opt.id}`}
                      className="text-red-600 hover:text-red-800 font-medium text-sm"
                    >
                      Voir
                    </Link>
                  </td>
                </tr>
              ))}
              {opportunities.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-stone-400 italic">
                    Aucune opportunité enregistrée pour le moment.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, color }: { title: string, value: number, icon: React.ReactNode, color: string }) {
  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-stone-100 flex items-center gap-4">
      <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center", color)}>
        {icon}
      </div>
      <div>
        <p className="text-stone-500 text-sm font-medium">{title}</p>
        <p className="text-2xl font-bold text-stone-900">{value}</p>
      </div>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
