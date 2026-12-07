import React, { useState } from 'react';
import { Calendar, Lock, Mail, Moon, Phone, Shield, Sun, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const ProfileView: React.FC = () => {
  const { currentUser, isAdmin, updateMyProfile, changeMyPassword } = useAuth();

  const [firstName, setFirstName] = useState(currentUser?.firstName || '');
  const [lastName, setLastName] = useState(currentUser?.lastName || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [passMsg, setPassMsg] = useState<string | null>(null);
  const [passErr, setPassErr] = useState<string | null>(null);

  const [isDark, setIsDark] = useState(
    () => localStorage.getItem('synapse_hpg_dark_mode') === 'true'
  );

  if (!currentUser) return null;

  const handleToggleDark = () => {
    const next = !isDark;
    setIsDark(next);
    if (next) {
      document.documentElement.classList.add('dark');
      document.body.classList.add('hpg-dark-theme');
      localStorage.setItem('synapse_hpg_dark_mode', 'true');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('hpg-dark-theme');
      localStorage.setItem('synapse_hpg_dark_mode', 'false');
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);
    const res = await updateMyProfile({ firstName, lastName, phone });
    if (res.success) {
      setProfileMsg('Profil mis à jour avec succès !');
    } else {
      setProfileErr(res.error || 'Erreur lors de la mise à jour.');
    }
  };

  const handlePasswordSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    setPassErr(null);
    if (newPass.length < 6) {
      setPassErr('Le nouveau mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (newPass !== confirmPass) {
      setPassErr('Les deux mots de passe ne correspondent pas.');
      return;
    }
    const res = await changeMyPassword(newPass);
    if (res.success) {
      setPassMsg('Votre mot de passe a été modifié avec succès !');
      setNewPass('');
      setConfirmPass('');
    } else {
      setPassErr(res.error || 'Impossible de modifier le mot de passe.');
    }
  };

  const initials = `${currentUser.firstName?.charAt(0) || currentUser.name.charAt(0) || 'U'}${
    currentUser.lastName?.charAt(0) || ''
  }`.toUpperCase();

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#0D131C]/95 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center text-lg font-extrabold shrink-0 ${
              isAdmin ? 'bg-slate-900 dark:bg-slate-700 text-white' : 'bg-[#159957] text-white'
            }`}
          >
            {isAdmin ? <Shield className="w-6 h-6" /> : initials}
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {currentUser.name}
            </h1>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                {isAdmin
                  ? 'Administrateur principal'
                  : `Enseignant · ${currentUser.subject || 'Général'}`}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                {currentUser.email}
              </span>
              {currentUser.phone && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    {currentUser.phone}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleDark}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          <span>{isDark ? 'Mode Jour' : 'Mode Nuit'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form
          onSubmit={handleProfileSave}
          className="bg-white dark:bg-[#0D131C]/95 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-4"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <User className="w-4 h-4 text-[#159957]" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Informations personnelles
            </h2>
          </div>

          {profileMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold">
              {profileMsg}
            </div>
          )}
          {profileErr && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold">
              {profileErr}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Prénom
              </label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Nom
              </label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
              Téléphone
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+33 6 00 00 00 00"
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold"
            />
          </div>

          <button
            type="submit"
            className="w-full h-10 rounded-xl bg-[#159957] hover:bg-[#117E47] text-white text-xs font-bold cursor-pointer transition-colors"
          >
            Enregistrer les modifications
          </button>
        </form>

        <form
          onSubmit={handlePasswordSave}
          className="bg-white dark:bg-[#0D131C]/95 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-4"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <Lock className="w-4 h-4 text-[#159957]" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Sécurité & Mot de passe
            </h2>
          </div>

          {passMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold">
              {passMsg}
            </div>
          )}
          {passErr && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold">
              {passErr}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
              Nouveau mot de passe
            </label>
            <input
              type="password"
              required
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="Minimum 6 caractères"
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
              Confirmer le nouveau mot de passe
            </label>
            <input
              type="password"
              required
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
              placeholder="••••••••"
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold"
            />
          </div>

          <button
            type="submit"
            className="w-full h-10 rounded-xl bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 dark:hover:bg-slate-600 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            Mettre à jour le mot de passe
          </button>
        </form>
      </div>

      <div className="bg-white dark:bg-[#0D131C]/95 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
        <Calendar className="w-4 h-4 text-[#159957] shrink-0" />
        <span>
          Statut du compte : <strong className="text-emerald-700 dark:text-emerald-400">Validé & Actif</strong>
        </span>
      </div>
    </div>
  );
};
