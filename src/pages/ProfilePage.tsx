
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

  const [loading, setLoading] = useState(true);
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

    const loadProfile = async () => {
      const { data, error } = await supabase
        .from("student_profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!active) return;

      if (error) {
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
        setStream(data.stream ?? "");
        setBio(data.bio ?? "");
        setYourWay(data.your_way ?? "");

        const storedAvatar = data.avatar_url ?? "";
        setAvatarInMeetings(Boolean(data.avatar_in_meetings));

        setAvatarPath(
          storedAvatar.startsWith("http") ? "" : storedAvatar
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

    loadProfile();

    return () => {
      active = false;
    };
  }, [user]);

  const save = async () => {
    if (!user) return;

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
          onboarding_complete: Boolean(fullName.trim() && username.trim()),
          education_level: educationLevel,
          institution: institution.trim() || null,
          class_name: className.trim() || null,
          stream: stream.trim() || null,
          bio: bio.trim() || null,
          your_way: yourWay.trim() || null,

          // Save the permanent storage path, never the temporary URL.
          avatar_url: avatarPath || null,
          avatar_in_meetings: avatarInMeetings,

          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );

    setSaving(false);

    if (error) {
      toast.error(
        error.code === "23505"
          ? "That username is already taken"
          : "Couldn't save your profile"
      );
      return;
    }

    toast.success('Profile saved');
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
          "Avatar upload failed. Check the private profile-avatars bucket and its policies."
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

        <section className="glass-card rounded-2xl p-5 mb-5 flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-muted overflow-hidden flex items-center justify-center">
            {avatarDisplayUrl ? (
              <img
                src={avatarDisplayUrl}
                alt="Profile"
                className="w-full h-full object-cover"
              />
            ) : (
              <UserRound className="w-8 h-8 text-muted-foreground" />
            )}
          </div>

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

        <section className="glass-card rounded-2xl p-5 space-y-4 mb-5">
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
            { label: "Class / Year", value: className, set: setClassName },
            { label: "Stream", value: stream, set: setStream },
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
        </section>

        <section className="glass-card rounded-2xl p-5 space-y-3 mb-5">
          <h2 className="font-medium">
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

        <div className="glass-card rounded-2xl p-4 mb-5 flex gap-3 items-start">
          <ShieldCheck className="w-5 h-5 text-primary shrink-0" />

          <p className="text-xs text-muted-foreground">
            Your existing email sign-in continues to work. Mobile verification
            will be available at launch; it is not required to use Āchāra.
          </p>
        </div>

        <button
          onClick={save}
          disabled={saving || uploadingAvatar}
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
