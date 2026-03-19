import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, setDoc, doc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { UserProfile } from '../types';
import { PROVINCES } from '../constants';
import { 
  UserPlus, 
  Trash2, 
  Shield, 
  Mail, 
  MapPin, 
  Search,
  AlertCircle,
  AlertTriangle
} from 'lucide-react';

import { handleFirestoreError, OperationType } from '../utils/firestoreErrorHandler';

export default function UserManagement() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [userToDelete, setUserToDelete] = useState<string | null>(null);
  const [newUser, setNewUser] = useState({
    email: '',
    name: '',
    province: PROVINCES[0],
    federation: '',
    role: 'federal' as const
  });

  useEffect(() => {
    const q = query(collection(db, 'users'));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const data = querySnapshot.docs.map(doc => doc.data() as UserProfile);
      setUsers(data);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching users:", error);
      handleFirestoreError(error, OperationType.GET, 'users');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUser.email) return;

    setIsSubmitting(true);
    setError(null);
    try {
      const tempId = newUser.email.replace(/\./g, '_');
      const userToSave: UserProfile = {
        ...newUser,
        uid: tempId
      };

      await setDoc(doc(db, 'users', tempId), userToSave);
      setUsers(prev => [...prev, userToSave]);
      setIsAdding(false);
      setNewUser({ email: '', name: '', province: PROVINCES[0], federation: '', role: 'federal' });
    } catch (err: any) {
      console.error("Error adding user:", err);
      if (err.message?.includes('permission-denied') || err.message?.includes('insufficient permissions')) {
        handleFirestoreError(err, OperationType.CREATE, 'users');
      } else {
        setError("Erreur lors de l'ajout de l'utilisateur. Vérifiez vos permissions.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = (uid: string) => {
    setUserToDelete(uid);
  };

  const executeDelete = async () => {
    if (!userToDelete) return;
    try {
      await deleteDoc(doc(db, 'users', userToDelete));
      setUsers(users.filter(u => u.uid !== userToDelete));
      setUserToDelete(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${userToDelete}`);
      setUserToDelete(null);
    }
  };

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-stone-900">Gestion des Utilisateurs</h1>
          <p className="text-stone-500">Autorisez les fédéraux à accéder à la plateforme.</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="bg-red-700 text-white px-6 py-3 rounded-2xl font-semibold flex items-center gap-2 hover:bg-red-800 transition-all shadow-lg"
        >
          <UserPlus size={20} />
          Nouvel Utilisateur
        </button>
      </header>

      {isAdding && (
        <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="bg-red-700 p-6 text-white flex items-center justify-between">
              <h2 className="text-xl font-bold">Ajouter un Fédéral</h2>
              <button onClick={() => setIsAdding(false)} className="hover:bg-red-600 p-1 rounded-lg">
                <Shield size={24} />
              </button>
            </div>
            <form onSubmit={handleAddUser} className="p-8 space-y-6">
              {error && (
                <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-start gap-3 text-red-700 text-sm">
                  <AlertCircle className="shrink-0 w-5 h-5" />
                  <p>{error}</p>
                </div>
              )}
              <div>
                <label className="block text-sm font-semibold text-stone-600 mb-2">Nom Complet</label>
                <input 
                  required
                  value={newUser.name}
                  onChange={e => setNewUser({...newUser, name: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-500 outline-none"
                  placeholder="Ex: Jean Mukendi"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-stone-600 mb-2">Email (Compte Google)</label>
                <input 
                  required
                  type="email"
                  value={newUser.email}
                  onChange={e => setNewUser({...newUser, email: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-500 outline-none"
                  placeholder="exemple@gmail.com"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-stone-600 mb-2">Province</label>
                  <select 
                    value={newUser.province}
                    onChange={e => setNewUser({...newUser, province: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-500 outline-none bg-stone-50"
                  >
                    {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-stone-600 mb-2">Fédération</label>
                  <input 
                    required
                    value={newUser.federation}
                    onChange={e => setNewUser({...newUser, federation: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-500 outline-none"
                    placeholder="Ex: Fédération de Goma"
                  />
                </div>
              </div>
              <div className="bg-amber-50 p-4 rounded-xl flex flex-col gap-2 text-amber-700 text-xs">
                <div className="flex gap-3">
                  <AlertCircle className="shrink-0" size={16} />
                  <p className="font-bold">Instructions pour l'accès :</p>
                </div>
                <ol className="list-decimal ml-8 space-y-1">
                  <li>Ajoutez l'email de l'utilisateur ici pour l'autoriser.</li>
                  <li>Allez dans votre <strong>Console Firebase</strong> {'>'} <strong>Authentication</strong>.</li>
                  <li>Cliquez sur <strong>"Add user"</strong> et créez l'identifiant avec un mot de passe.</li>
                </ol>
              </div>
              <div className="flex gap-3 pt-4">
                <button 
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setIsAdding(false)}
                  className="flex-1 px-6 py-3 rounded-xl border border-stone-200 font-semibold hover:bg-stone-50 disabled:opacity-50"
                >
                  Annuler
                </button>
                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 bg-red-700 text-white px-6 py-3 rounded-xl font-semibold hover:bg-red-800 shadow-lg disabled:opacity-50 flex items-center justify-center"
                >
                  {isSubmitting ? <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div> : "Confirmer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="bg-white rounded-3xl shadow-sm border border-stone-100 overflow-hidden">
        <div className="p-6 border-b border-stone-100">
          <div className="relative max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" size={20} />
            <input 
              type="text"
              placeholder="Rechercher un utilisateur..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-xl border border-stone-200 focus:border-red-500 outline-none"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-stone-50 text-stone-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4 font-semibold">Utilisateur</th>
                <th className="px-6 py-4 font-semibold">Province / Fédération</th>
                <th className="px-6 py-4 font-semibold">Rôle</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr><td colSpan={4} className="px-6 py-12 text-center text-stone-400">Chargement...</td></tr>
              ) : filteredUsers.map((user) => (
                <tr key={user.uid} className="hover:bg-stone-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-red-100 text-red-700 flex items-center justify-center font-bold">
                        {user.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold text-stone-900">{user.name}</p>
                        <p className="text-xs text-stone-500 flex items-center gap-1">
                          <Mail size={12} /> {user.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5 text-stone-600 text-sm">
                      <MapPin size={14} className="text-stone-400" />
                      <span>{user.province || 'National'}</span>
                      {user.federation && <span className="text-stone-300">/ {user.federation}</span>}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                      (user.role === 'admin' || user.email === 'baserepublicaine@gmail.com') ? "bg-red-100 text-red-700" : "bg-stone-100 text-stone-600"
                    )}>
                      {user.email === 'baserepublicaine@gmail.com' ? 'admin' : user.role}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {user.email !== 'baserepublicaine@gmail.com' && (
                      <button 
                        onClick={() => confirmDelete(user.uid)}
                        className="p-2 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {/* Delete Confirmation Modal */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-stone-900">Supprimer l'utilisateur</h3>
                  <p className="text-sm text-stone-500 mt-1">
                    Êtes-vous sûr de vouloir supprimer cet utilisateur ? Il n'aura plus accès à la plateforme.
                  </p>
                </div>
              </div>
              
              <div className="flex items-center justify-end gap-3 mt-8">
                <button
                  onClick={() => setUserToDelete(null)}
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

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
