import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Loader2, Mail, Send, Star } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import AppLayout from "@/components/layout/AppLayout";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

interface ReviewRow {
  id: string;
  user_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  email?: string | null;
}

interface AdminReview {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  email: string | null;
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

const Stars = ({ rating, className }: { rating: number; className?: string }) => (
  <span className={cn("flex items-center gap-0.5", className)} aria-label={`${rating} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((value) => (
      <Star
        key={value}
        className={cn("h-3.5 w-3.5", value <= rating ? "fill-current text-primary" : "text-muted-foreground")}
      />
    ))}
  </span>
);

const ReviewsPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [myReviews, setMyReviews] = useState<ReviewRow[]>([]);
  const [allReviews, setAllReviews] = useState<AdminReview[] | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReviews = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const [{ data: own }, { data: every }] = await Promise.all([
      supabase
        .from("reviews")
        .select("id, user_id, rating, comment, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase.rpc("list_all_reviews"),
    ]);
    setMyReviews((own as ReviewRow[]) ?? []);
    // list_all_reviews only returns rows for the admin account.
    setAllReviews(Array.isArray(every) ? (every as AdminReview[]) : null);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  const submit = async () => {
    if (!user || rating === 0) {
      toast.error("Please choose a star rating first");
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.from("reviews").insert({
      user_id: user.id,
      rating,
      comment: comment.trim() ? comment.trim() : null,
    });
    setSubmitting(false);
    if (error) {
      console.error("Review submit failed", error);
      toast.error("Could not send your review. Please try again.");
      return;
    }
    toast.success("Thank you — your review was sent 💛");
    setRating(0);
    setComment("");
    void loadReviews();
  };

  return (
    <AppLayout>
      <SEO
        title="Support & Feedback | Āchāra"
        description="Rate Āchāra and share feedback that goes straight to the team."
        path="/reviews"
      />
      <div className="min-h-screen px-6 pt-8 pb-40">
        <header className="mb-8 flex items-center gap-3">
          <Button onClick={() => navigate("/more")} variant="outline" size="icon" aria-label="Back to More">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-serif font-semibold text-foreground">Support & Feedback</h1>
            <p className="text-sm text-muted-foreground">Your words help Āchāra grow</p>
          </div>
        </header>

        <section className="glass-card rounded-2xl p-5 mb-5 space-y-3" aria-label="Student support">
          <h2 className="font-medium">Need help?</h2>
          <p className="text-sm text-muted-foreground">FAQ: Check your internet connection and sign-in status if a feature does not load. Report bugs with the page name and error message; never include passwords or API keys.</p>
          <a className="inline-flex rounded-xl border px-4 py-2 text-sm" href="mailto:achara.support@gmail.com?subject=Achara%20Support">Contact support / Report a problem</a>
        </section>
        <section className="glass-card rounded-2xl p-5 mb-8" aria-labelledby="write-review-heading">
          <h2 id="write-review-heading" className="mb-1 font-medium text-foreground">How is your experience?</h2>
          <p className="mb-4 text-sm text-muted-foreground">Reviews reach the Āchāra team directly.</p>
          <div className="mb-4 flex items-center gap-1" role="radiogroup" aria-label="Star rating">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={rating === value}
                aria-label={`${value} star${value > 1 ? "s" : ""}`}
                onMouseEnter={() => setHovered(value)}
                onMouseLeave={() => setHovered(0)}
                onClick={() => setRating(value)}
                className="rounded-lg p-1 transition-transform hover:scale-110 focus-visible:outline focus-visible:outline-primary"
              >
                <Star
                  className={cn(
                    "h-8 w-8 transition-colors",
                    value <= (hovered || rating) ? "fill-current text-primary" : "text-muted-foreground",
                  )}
                />
              </button>
            ))}
          </div>
          <Textarea
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder="What do you love? What could be better?"
            rows={4}
            maxLength={1000}
            className="mb-4 resize-none"
            aria-label="Your review"
          />
          <Button onClick={submit} disabled={submitting || rating === 0} className="w-full">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Send review
          </Button>
        </section>

        {loading ? (
          <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading your reviews…
          </p>
        ) : myReviews.length > 0 ? (
          <section className="mb-8" aria-labelledby="my-reviews-heading">
            <h2 id="my-reviews-heading" className="mb-3 text-sm font-medium uppercase tracking-wider text-muted-foreground">
              Your reviews
            </h2>
            <ul className="space-y-3">
              {myReviews.map((review) => (
                <li key={review.id} className="glass-card rounded-2xl p-4">
                  <div className="mb-1 flex items-center justify-between gap-3">
                    <Stars rating={review.rating} />
                    <span className="text-xs text-muted-foreground">{formatDate(review.created_at)}</span>
                  </div>
                  {review.comment && <p className="text-sm text-foreground">{review.comment}</p>}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {allReviews && allReviews.length > 0 ? (
          <section className="mb-8" aria-labelledby="student-reviews-heading">
            <div className="mb-3 flex items-center gap-2">
              <Mail className="h-4 w-4 text-primary" />
              <h2 id="student-reviews-heading" className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
                Reviews from students
              </h2>
            </div>
            <ul className="space-y-3">
              {allReviews.map((review) => (
                <li key={review.id} className="glass-card rounded-2xl p-4">
                  <div className="mb-1 flex items-center justify-between gap-3">
                    <Stars rating={review.rating} />
                    <span className="text-xs text-muted-foreground">{formatDate(review.created_at)}</span>
                  </div>
                  {review.comment && <p className="text-sm text-foreground">{review.comment}</p>}
                  {review.email && <p className="mt-2 text-xs text-muted-foreground">From: {review.email}</p>}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </AppLayout>
  );
};

export default ReviewsPage;
