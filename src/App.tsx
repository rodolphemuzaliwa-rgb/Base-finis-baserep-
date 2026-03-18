import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, query, where, getDocs, setDoc, deleteDoc, doc, getDoc, getDocFromServer } from 'firebase/firestore';
import { auth, db } from './firebase';
import { UserProfile } from './types';
import { AlertCircle } from 'lucide-react';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import OpportunityForm from './pages/OpportunityForm';
import OpportunityList from './pages/OpportunityList';
import OpportunityView from './pages/OpportunityView';
import UserManagement from './pages/UserManagement';
import Layout from './components/Layout';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  isAdmin: false,
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Test connection as required
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
        }
      }
    };
    testConnection();

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const docRef = doc(db, 'users', firebaseUser.uid);
          const docSnap = await getDoc(docRef);
          
          if (docSnap.exists()) {
            const data = docSnap.data() as UserProfile;
            // Force admin role for the main admin email
            if (firebaseUser.email === 'baserepublicaine@gmail.com') {
              data.role = 'admin';
              data.province = 'National';
              data.federation = '';
            }
            setProfile(data);
            setLoading(false);
          } else {
            // Try searching by email (pre-authorized users added by admin)
            const q = query(collection(db, 'users'), where('email', '==', firebaseUser.email));
            const querySnap = await getDocs(q);
            
            if (!querySnap.empty) {
              const preAuthDoc = querySnap.docs[0];
              const data = preAuthDoc.data() as UserProfile;
              
              const newProfile = { ...data, uid: firebaseUser.uid };
              if (firebaseUser.email === 'baserepublicaine@gmail.com') {
                newProfile.role = 'admin';
                newProfile.province = 'National';
                newProfile.federation = '';
              }
              
              await setDoc(doc(db, 'users', firebaseUser.uid), newProfile);
              if (preAuthDoc.id !== firebaseUser.uid) {
                await deleteDoc(doc(db, 'users', preAuthDoc.id));
              }
              setProfile(newProfile);
              setLoading(false);
            } else if (firebaseUser.email === 'baserepublicaine@gmail.com') {
              const adminProfile: UserProfile = {
                uid: firebaseUser.uid,
                email: firebaseUser.email!,
                role: 'admin',
                name: 'Administrateur National',
                province: 'National',
              };
              await setDoc(doc(db, 'users', firebaseUser.uid), adminProfile);
              setProfile(adminProfile);
              setLoading(false);
            } else {
              setProfile(null);
              setLoading(false);
            }
          }
        } catch (error) {
          console.error("Error fetching profile:", error);
          // Fallback for admin if firestore fails
          if (firebaseUser.email === 'baserepublicaine@gmail.com') {
            setProfile({
              uid: firebaseUser.uid,
              email: firebaseUser.email!,
              role: 'admin',
              name: 'Administrateur National',
              province: 'National',
            });
          } else {
            setProfile(null);
          }
          setLoading(false);
        }
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const value = {
    user,
    profile,
    loading,
    isAdmin: profile?.role === 'admin',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function AuthGuard({ children, adminOnly = false }: { children: ReactNode; adminOnly?: boolean }) {
  const { user, profile, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-white">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!profile && !loading) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-[2.5rem] shadow-2xl max-w-lg w-full p-10 text-center border border-stone-100">
          <div className="w-20 h-20 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertCircle size={48} />
          </div>
          <h1 className="text-2xl font-bold text-stone-900 mb-4">Accès Non Autorisé</h1>
          <p className="text-stone-500 mb-8">
            Votre compte ({user.email}) n'est pas encore autorisé à accéder à cette plateforme. 
            Veuillez contacter l'administrateur national pour obtenir l'accès.
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => window.location.reload()}
              className="flex-1 bg-stone-100 hover:bg-stone-200 text-stone-700 py-4 rounded-2xl font-bold transition-all active:scale-[0.98]"
            >
              Réessayer
            </button>
            <button
              onClick={() => auth.signOut()}
              className="flex-1 bg-red-700 hover:bg-red-800 text-white py-4 rounded-2xl font-bold transition-all active:scale-[0.98]"
            >
              Se déconnecter
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (adminOnly && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route path="/" element={<AuthGuard><Layout /></AuthGuard>}>
            <Route index element={<Dashboard />} />
            <Route path="opportunities" element={<OpportunityList />} />
            <Route path="opportunities/new" element={<OpportunityForm />} />
            <Route path="opportunities/view/:id" element={<OpportunityView />} />
            <Route path="opportunities/edit/:id" element={<OpportunityForm />} />
            <Route path="users" element={<AuthGuard adminOnly><UserManagement /></AuthGuard>} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
