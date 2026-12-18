import {EarnedProfileFrame} from "@/components/study/ProfileFrame";
import Achievements from "@/components/study/Achievements";
import {availableSubjects,readAcademic,saveAcademic,gradeFrom,grades,boards,boardChoice} from '@/lib/academicProfile';
import {Plus,X} from 'lucide-react';

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserRound,
  Save,
  Loader2,
  Camera,
  ShieldCheck,
} from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import SEO from "@/components/SEO";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const AVATAR_BUCKET = "profile-avatars";
const AVATAR_URL_TTL = 60 * 60;

const ProfilePage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [academic,setAcademic]=useState(()=>readAcademic(user?.id||''));
  const [extraSubject,setExtraSubject]=useState('');
  const [personalize,setPersonalize]=useState(true);
  const [tab,setTab]=useState<'personal'|'academic'|'learning'|'achievements'>('academic');
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [verifiedPhone, setVerifiedPhone] = useState("");
  const [educationLevel, setEducationLevel] = useState("Higher Secondary");
  const [institution, setInstitution] = useState("");
  const [className, setClassName] = useState("");
  const [stream, setStream] = useState("");
  const [bio, setBio] = useState("");
  const [yourWay, setYourWay] = useState("");

  // Store the permanent storage path separately from the temporary URL.
  const [avatarPath, setAvatarPath] = useState("");
  const [avatarInMeetings,setAvatarInMeetings]=useState(false);
  const [avatarDisplayUrl, setAvatarDisplayUrl] = useState("");

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setLoadFailed(false);

    const loadProfile = async () => {
      const { data, error } = await supabase
        .from("student_profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!active) return;

      if (error) {
        console.warn("Profile load failed", error.code);
        setLoadFailed(true);
        toast.error("Couldn't load your profile");
        setLoading(false);
        return;
      }

      if (data) {
        setFullName(data.full_name ?? "");
        setUsername(data.username ?? "");
        setPhone(user.phone ?? data.phone ?? "");
        setVerifiedPhone(data.phone_verified && user.phone === data.phone ? user.phone : "");
        setEducationLevel(data.education_level ?? "Higher Secondary");
        setInstitution(data.institution ?? "");
        setClassName(data.class_name ?? "");
        const local=readAcademic(user.id);
        setAcademic({...local,board:data.academic_board??local.board,subjects:data.academic_subjects??local.subjects,grade:gradeFrom(data.class_name)||local.grade,stream:data.stream||local.stream});
        setPersonalize(localStorage.getItem('achara-personalize:'+user.id)!=='false');
        setStream(data.stream ?? "");
        setBio(data.bio ?? "");
        setYourWay(data.your_way ?? "");

        const storedAvatar = data.avatar_url ?? "";
        setAvatarInMeetings(Boolean(data.avatar_in_meetings));

        setAvatarPath(
          storedAvatar
        );

        if (storedAvatar.startsWith("http")) {
          // Compatibility with profiles saved using the old public URL.
          setAvatarDisplayUrl(storedAvatar);
        } else if (storedAvatar) {
          const { data: signedData, error: signedError } =
            await supabase.storage
              .from(AVATAR_BUCKET)
              .createSignedUrl(storedAvatar, AVATAR_URL_TTL);

          if (!active) return;

          if (signedError) {
            console.error("Avatar URL error:", signedError);
            setAvatarDisplayUrl("");
          } else {
            setAvatarDisplayUrl(signedData.signedUrl);
          }
        }
      } else {
        setFullName(
          user.user_metadata?.full_name ??
          user.user_metadata?.name ??
          ""
        );
      }

      if (active) setLoading(false);
    };

    void loadProfile().catch(() => { if (active) { setLoadFailed(true); setLoading(false); toast.error("Couldn't load your profile. Please refresh and try again."); } });

    return () => {
      active = false;
    };
  }, [user]);

  const save = async () => {
    if (!user || saving || loadFailed) return;
    setSaveError("");

    if (
      username &&
      !/^[a-zA-Z0-9_]{3,24}$/.test(username)
    ) {
      toast.error(
        "Username must be 3–24 characters using letters, numbers or underscores"
      );
      return;
    }

    if (phone.trim() && !/^\+[1-9]\d{7,14}$/.test(phone.trim())) {
      toast.error("Enter the mobile number with country code, or leave it blank");
      return;
    }

    setSaving(true);

    try {
    const { error } = await supabase
      .from("student_profiles")
      .upsert(
        {
          user_id: user.id,
          full_name: fullName.trim(),
          username: username.trim().toLowerCase() || null,
          // Phone is optional and unverified until real SMS service is configured.
          phone: phone.trim() || null,
          phone_verified: Boolean(verifiedPhone && verifiedPhone === phone.trim()),
          ...(fullName.trim() && username.trim() ? { onboarding_complete: true } : {}),
          education_level: educationLevel,
          institution: institution.trim() || null,
          academic_board: academic.board.trim() || null,
          academic_subjects: [...new Set(academic.subjects.map(s=>s.trim()).filter(Boolean))].slice(0,40),
          class_name: academic.grade ? `Class ${academic.grade}` : className.trim() || null,
          stream: academic.grade ? (academic.grade>=11?academic.stream:null) : stream.trim() || null,
          bio: bio.trim() || null,
          your_way: yourWay.trim() || null,

          // Save the permanent storage path, never the temporary URL.
          avatar_url: avatarPath || null,
          avatar_in_meetings: avatarInMeetings,

          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      ).select("user_id").single();

    if (error) {
      // Log the diagnostic code only; never include profile fields or credentials.
      console.warn("Profile save failed", error.code);
      const message = error.code === "23505"
        ? "That username is already taken. Choose another one."
        : error.code === "42501" || error.code === "PGRST301"
          ? "Your session or profile access could not be verified. Sign in again and retry."
          : "Couldn't save your profile. Your changes are still here; please retry.";
      const code = /^[a-zA-Z0-9_-]{1,20}$/.test(error.code || "") ? ` (Reference: ${error.code})` : "";
      setSaveError(message + code);
      toast.error(message);
      return;
    }

    // The database is authoritative. Only update the local cache after the
    // complete profile write succeeds; do not silently report partial saves.
    try {
      saveAcademic(user.id,{...academic,board:academic.board.trim(),subjects:[...new Set(academic.subjects.map(s=>s.trim()).filter(Boolean))].slice(0,40)});
      localStorage.setItem('achara-personalize:'+user.id,String(personalize));
    } catch {
      toast.warning('Profile saved, but learning preferences could not be cached on this device.');
      return;
    }
    window.dispatchEvent(new Event('achara:profile-updated'));
    toast.success('Profile saved');
    } catch {
      setSaveError("Couldn't confirm the save. Check your connection, then retry.");
      toast.error("Couldn't confirm the save. Please retry.");
    } finally { setSaving(false); }
  };

  const uploadAvatar = async (file?: File) => {
    if (!user || !file) return;

    if (
      !file.type.startsWith("image/") ||
      file.size > 3 * 1024 * 1024
    ) {
      toast.error("Choose an image smaller than 3 MB");
      return;
    }

    setUploadingAvatar(true);

    try {
      const extension =
        file.name.split(".").pop()?.toLowerCase() || "jpg";

      const path = `${user.id}/avatar.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from(AVATAR_BUCKET)
        .upload(path, file, {
          upsert: true,
          contentType: file.type,
        });

      if (uploadError) {
        console.error("Avatar upload error:", uploadError);
        toast.error(
          "Photo upload failed. Please try again."
        );
        return;
      }

      const { data: signedData, error: signedError } =
        await supabase.storage
          .from(AVATAR_BUCKET)
          .createSignedUrl(path, AVATAR_URL_TTL);

      if (signedError) {
        console.error("Avatar URL error:", signedError);
        toast.error("Photo uploaded, but its preview could not be loaded.");
        return;
      }

      const saved=await supabase.from("student_profiles")
        .upsert({
          user_id:user.id,
          avatar_url:path
        },{onConflict:"user_id"});

      if(saved.error){
        toast.error("Photo uploaded but profile could not be updated");
        return;
      }

      setAvatarPath(path);
      setAvatarDisplayUrl(signedData.signedUrl);

      window.dispatchEvent(new Event("achara:profile-updated"));

      toast.success("Profile photo updated");
    } finally {
      setUploadingAvatar(false);
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="p-8 text-center text-muted-foreground">
          Loading profile…
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <SEO
        title="Student Profile | Āchāra"
        description="Manage your Āchāra student profile and AI preferences."
        path="/profile"
      />

      <div className="min-h-screen px-6 pt-8 pb-28 max-w-2xl mx-auto">
        <header className="mb-6">
          <h1 className="text-3xl font-serif font-semibold text-foreground">
            My Profile
          </h1>
          <p className="text-sm text-muted-foreground">
            Your student identity and learning preferences
          </p>
        </header>

        <section className="border bg-card rounded-2xl p-5 mb-5 flex items-center gap-4">
          <div className="w-16 h-16 shrink-0"><EarnedProfileFrame owner={user?.id||"local-guest"}>
            {avatarDisplayUrl ? (
              <img
                src={avatarDisplayUrl}
                alt="Profile"
                className="w-full h-full object-cover"
              />
            ) : (
              <UserRound className="w-8 h-8 text-muted-foreground" />
            )}
          </EarnedProfileFrame></div>

          <div className="flex-1">
            <p className="font-medium text-foreground">
              {fullName || "Student"}
            </p>

            <p className="text-xs text-muted-foreground">
              {user?.email}
            </p>

            <label
              className={`inline-flex items-center gap-1 mt-2 text-xs text-primary ${
                uploadingAvatar
                  ? "opacity-50 cursor-not-allowed"
                  : "cursor-pointer"
              }`}
            >
              {uploadingAvatar ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Camera className="w-3 h-3" />
              )}

              {uploadingAvatar ? "Uploading..." : "Change photo"}

              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={uploadingAvatar}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  uploadAvatar(file);
                  event.target.value = "";
                }}
              />
            </label>
          </div>
        </section>

        <div className="flex gap-1 rounded-xl border p-1 mb-4" role="group" aria-label="Profile sections">{(['personal','academic','learning','achievements'] as const).map(t=><button key={t} className={'flex-1 rounded-lg px-2 py-2 text-sm capitalize '+(tab===t?'bg-muted text-foreground':'text-muted-foreground')} onClick={()=>setTab(t)}>{t}</button>)}</div>
        {tab==='achievements'&&<Achievements owner={user?.id||'guest'}/>}
        {tab==='personal'&&<section className="border bg-card rounded-2xl p-5 space-y-4 mb-5">
          <h2 className="font-medium">Student information</h2>

          <label className="flex items-start gap-3 border rounded-xl p-3">
            <input type="checkbox"
              checked={avatarInMeetings}
              onChange={e=>setAvatarInMeetings(e.target.checked)}/>
            <span>
              <strong className="text-sm">
                Show my profile photo to meeting participants
              </strong>
              <span className="block text-xs text-muted-foreground mt-1">
                Your photo can be viewed by other connected room members.
                Turn this off and save your profile if you prefer initials.
              </span>
            </span>
          </label>

          {[
            { label: "Full name", value: fullName, set: setFullName },
            { label: "Username", value: username, set: setUsername },
            { label: "Institution", value: institution, set: setInstitution },
          ].map((field) => (
            <label
              key={field.label}
              className="block text-sm text-muted-foreground"
            >
              {field.label}

              <input
                value={field.value}
                onChange={(event) => field.set(event.target.value)}
                className="mt-1 w-full rounded-xl bg-muted px-3 py-2.5 text-foreground outline-none focus:ring-2 focus:ring-primary/40"
              />
            </label>
          ))}

          <div className="rounded-xl bg-muted/50 p-3 space-y-2">
            <label className="block text-sm text-muted-foreground" htmlFor="optional-mobile-number">
              Mobile number (optional)
            </label>
            <input id="optional-mobile-number" type="tel" autoComplete="tel" value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="+919876543210" className="w-full rounded-xl bg-muted p-3 text-foreground" />
            <p className="text-xs text-muted-foreground">
              {verifiedPhone && phone.trim() === verifiedPhone
                ? 'Previously verified number. SMS verification for new numbers will be available at launch.'
                : 'Phone verification is deferred until launch. Adding a number here does not verify it.'}
            </p>
          </div>

          <label className="block text-sm text-muted-foreground">
            Education level

            <select
              value={educationLevel}
              onChange={(event) => setEducationLevel(event.target.value)}
              className="mt-1 w-full rounded-xl bg-muted px-3 py-2.5 text-foreground"
            >
              <option>Secondary</option>
              <option>Higher Secondary</option>
              <option>Undergraduate</option>
              <option>Postgraduate</option>
              <option>Other</option>
            </select>
          </label>

          <label className="block text-sm text-muted-foreground">
            Short bio

            <textarea
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              maxLength={300}
              rows={2}
              className="mt-1 w-full rounded-xl bg-muted px-3 py-2.5 text-foreground"
            />
          </label>
        </section>}
        {tab==='academic'&&<section className="border bg-card rounded-2xl p-5 space-y-4 mb-5">
        <h2 className="font-medium">Academic information</h2><div className="grid sm:grid-cols-2 gap-3"><label className="text-sm">Board<select value={boardChoice(academic.board)} onChange={e=>setAcademic(v=>({...v,board:e.target.value}))} className="block w-full rounded-xl bg-muted p-3 mt-1"><option value="">Select board</option>{boards.map(b=><option key={b} value={b}>{b}</option>)}</select>{boardChoice(academic.board)==='Other'&&<input aria-label="Other education board" value={academic.board==='Other'?'':academic.board} onChange={e=>setAcademic(v=>({...v,board:e.target.value||'Other'}))} className="block w-full rounded-xl bg-muted p-3 mt-2" placeholder="Enter your board" maxLength={80}/>}</label><label className="text-sm">Class / Year<select className="block w-full rounded-xl bg-muted p-3 mt-1" value={academic.grade} onChange={e=>setAcademic(v=>({...v,grade:+e.target.value,stream:+e.target.value<11?'':v.stream}))}><option value={0}>Select class</option>{grades.map(g=><option key={g} value={g}>Class {g}</option>)}</select></label></div>
        {academic.grade>=11&&<label className="block text-sm">Stream<select className="block w-full rounded-xl bg-muted p-3 mt-1" value={academic.stream} onChange={e=>setAcademic(v=>({...v,stream:e.target.value}))}><option value="">Select stream</option>{['PCM','PCB','PCMB','Science','Commerce','Humanities','Other'].map(t=><option key={t}>{t}</option>)}</select></label>}
        <h3 className="font-medium">My subjects <span className="text-xs text-muted-foreground">({academic.subjects.length})</span></h3><div className="flex flex-wrap gap-2">{academic.subjects.map(x=><button key={x} aria-label={'Remove '+x} onClick={()=>setAcademic(v=>({...v,subjects:v.subjects.filter(y=>y!==x)}))} className="flex items-center gap-2 rounded-lg border border-primary/30 px-3 py-2 text-sm">{x}<X size={13}/></button>)}</div>
        {academic.grade>0&&<><h3 className="font-medium">Available subjects</h3><p className="text-xs text-muted-foreground">Suggested subjects for this class and stream. Choose those offered by your school.</p><div className="grid sm:grid-cols-2 gap-2">{availableSubjects(academic.board,academic.grade,academic.stream).filter(x=>!academic.subjects.includes(x)).map(x=><button key={x} className="flex justify-between items-center rounded-lg border p-2.5 text-sm text-left" onClick={()=>setAcademic(v=>({...v,subjects:[...v.subjects,x]}))}>{x}<Plus size={15}/></button>)}</div><form className="flex gap-2" onSubmit={e=>{e.preventDefault();const value=extraSubject.trim();if(value)setAcademic(v=>({...v,subjects:[...new Set([...v.subjects,value])].slice(0,40)}));setExtraSubject('')}}><input value={extraSubject} onChange={e=>setExtraSubject(e.target.value)} maxLength={80} className="min-w-0 flex-1 rounded-xl bg-muted p-3 text-sm" placeholder="Other school subject"/><button className="border rounded-xl px-3" aria-label="Add subject"><Plus size={18}/></button></form></>}
        <p className="text-xs text-muted-foreground">Save your profile to update Academic Course. Removing a subject does not erase past progress. Your choices are saved with your profile.</p></section>}
        {tab==='learning'&&<>
        <section className="border bg-card rounded-2xl p-5 space-y-3 mb-5">
          <label className="block text-sm mb-3">Learning mode<select className="block w-full rounded-xl bg-muted p-3 mt-1" defaultValue={localStorage.getItem('achara-tutor-mode')||'teacher'} onChange={e=>localStorage.setItem('achara-tutor-mode',e.target.value)}>{[['teacher','Personal teacher'],['revision','Revision companion'],['quiz','Quiz mode'],['exam','Exam preparation'],['assistant','Personal assistant']].map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label><h2 className="font-medium">
            Your Way — AI response preferences
          </h2>

          <p className="text-xs text-muted-foreground">
            Describe how you want Āchāra to explain, teach and respond.
          </p>

          <textarea
            value={yourWay}
            onChange={(event) => setYourWay(event.target.value)}
            maxLength={1200}
            rows={5}
            placeholder="For example: Explain concepts step by step, use simple language, give practical examples and challenge my reasoning when needed."
            className="w-full rounded-xl bg-muted px-3 py-2.5 text-sm text-foreground"
          />

          <p className="text-right text-xs text-muted-foreground">
            {yourWay.length}/1200
          </p>
        </section>

        <label className="flex gap-3 items-center border rounded-xl p-3 mb-4 text-sm"><input type="checkbox" checked={personalize} onChange={e=>setPersonalize(e.target.checked)}/>Use my assessment results to personalize Copilot</label>
        <div className="border bg-card rounded-2xl p-4 mb-5 flex gap-3 items-start">
          <ShieldCheck className="w-5 h-5 text-primary shrink-0" />

          <p className="text-xs text-muted-foreground">
            Your existing email sign-in continues to work. Mobile verification
            will be available at launch; it is not required to use Āchāra.
          </p>
        </div>

        </>}
        {loadFailed&&<p role="alert" className="text-sm text-primary mb-3">Your profile could not be loaded. Refresh this page before making changes.</p>}
        {saveError&&<p role="alert" className="text-sm text-primary mb-3">{saveError}</p>}
        <button
          onClick={save}
          disabled={saving || uploadingAvatar || loadFailed}
          className="w-full lotus-gradient text-primary-foreground rounded-2xl py-3 font-medium flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}

          Save profile
        </button>
      </div>
    </AppLayout>
  );
};

export default ProfilePage;
