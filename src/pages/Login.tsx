import React, { useState } from 'react';
import { signInWithPopup, GoogleAuthProvider, signInWithEmailAndPassword } from 'firebase/auth';
import { auth, db } from '../firebase';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, AlertCircle, Mail, Lock, LogIn } from 'lucide-react';

export default function Login() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState('baserepublicaine@gmail.com');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const checkAuthorization = async (user: any) => {
    // Check if user exists in our database by UID
    const docRef = doc(db, 'users', user.uid);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists() || user.email === 'baserepublicaine@gmail.com') {
      return true;
    }

    // Check if user was pre-authorized by email
    const q = query(collection(db, 'users'), where('email', '==', user.email));
    const querySnap = await getDocs(q);
    
    return !querySnap.empty;
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      const isAuthorized = await checkAuthorization(user);

      if (isAuthorized) {
        navigate('/');
      } else {
        await auth.signOut();
        setError(`Accès refusé. Le compte ${user.email} n'est pas autorisé.`);
      }
    } catch (err: any) {
      console.error("Google Login Error:", err);
      if (err.code === 'auth/popup-closed-by-user') {
        setError("La fenêtre de connexion a été fermée.");
      } else if (err.code === 'auth/popup-blocked') {
        setError("Le popup de connexion a été bloqué par votre navigateur.");
      } else {
        setError(`Erreur de connexion Google : ${err.message || "Inconnue"}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      const user = result.user;

      const isAuthorized = await checkAuthorization(user);

      if (isAuthorized) {
        navigate('/');
      } else {
        await auth.signOut();
        setError("Accès refusé. Votre profil n'est pas configuré dans l'application.");
      }
    } catch (err: any) {
      console.error("Email Login Error:", err);
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError("Email ou mot de passe incorrect.");
      } else if (err.code === 'auth/too-many-requests') {
        setError("Trop de tentatives infructueuses. Compte temporairement bloqué.");
      } else if (err.code === 'auth/network-request-failed') {
        setError("Erreur réseau. Vérifiez votre connexion internet.");
      } else {
        setError(`Erreur de connexion : ${err.message || "Inconnue"}`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-red-700 p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl overflow-hidden">
        <div className="p-8 text-center bg-red-700 text-white">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-white rounded-2xl mb-6 shadow-inner">
            <TrendingUp className="text-red-700 w-12 h-12" />
          </div>
          <h1 className="text-4xl font-black tracking-tighter uppercase mb-2">BR</h1>
          <p className="text-sm font-bold tracking-[0.2em] uppercase opacity-90">Base Républicaine</p>
        </div>
        
        <div className="p-8">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-bold text-stone-800 mb-2">Connexion</h2>
            <p className="text-stone-500">Accédez à la plateforme de gestion</p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-start gap-3 text-red-700 text-sm animate-in fade-in slide-in-from-top-4">
              <AlertCircle className="shrink-0 w-5 h-5" />
              <p>{error}</p>
            </div>
          )}

          <div className="space-y-6">
            <button
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 bg-white border border-stone-200 text-stone-700 py-4 rounded-2xl font-bold hover:bg-stone-50 transition-all active:scale-[0.98] disabled:opacity-50 shadow-sm"
            >
              <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
              Continuer avec Google
            </button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-stone-100"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase tracking-widest text-stone-400">
                <span className="bg-white px-4">Ou par email</span>
              </div>
            </div>

            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-bold text-stone-600 ml-1">Email</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 rounded-2xl border border-stone-200 focus:border-red-500 outline-none transition-all bg-stone-50"
                    placeholder="votre@email.com"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-stone-600 ml-1">Mot de passe</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 rounded-2xl border border-stone-200 focus:border-red-500 outline-none transition-all bg-stone-50"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-red-700 hover:bg-red-800 text-white py-4 rounded-2xl font-bold text-lg shadow-lg shadow-red-100 transition-all active:scale-[0.98] disabled:opacity-50"
              >
                {loading ? <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-white mx-auto"></div> : "Se connecter"}
              </button>
            </form>
          </div>

          <div className="mt-8 text-center">
            <p className="text-xs text-stone-400">
              © {new Date().getFullYear()} La Base Républicaine - RDC
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
