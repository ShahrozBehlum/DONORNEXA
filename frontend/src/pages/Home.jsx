import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Users, Siren, ShieldCheck, HeartHandshake, UserCheck, Lock, Zap, ClipboardList } from "lucide-react";
import api from "../services/api";
import { bloodGroups } from "../services/constants";
import HeroIllustration from "../components/HeroIllustration";
import EmergencyCard from "../components/EmergencyCard";
import Loader from "../components/Loader";

function Home() {
  const [stats, setStats] = useState({ totalDonors: 0, activeRequests: 0, verifiedHospitals: 0, successfulDonations: 0 });
  const [requests, setRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(true);

  // Load statistics and emergency requests from the backend when the page opens
  useEffect(function () {
    async function loadData() {
      try {
        const statsResponse = await api.get("/public/stats");
        setStats(statsResponse.data);
      } catch (error) {
        console.log("Could not load statistics");
      }

      try {
        const requestsResponse = await api.get("/requests/public");
        setRequests(requestsResponse.data.requests.slice(0, 6)); // show only 6 on the home page
      } catch (error) {
        console.log("Could not load emergency requests");
      }
      setLoadingRequests(false);
    }

    loadData();
  }, []);

  const statItems = [
    { label: "Total Registered Donors", value: stats.totalDonors, icon: Users },
    { label: "Active Blood Requests", value: stats.activeRequests, icon: Siren },
    { label: "Verified Hospitals", value: stats.verifiedHospitals, icon: ShieldCheck },
    { label: "Successful Donations", value: stats.successfulDonations, icon: HeartHandshake },
  ];

  const reasons = [
    { title: "Verified Hospitals", text: "Only hospitals checked by our admin can ask for blood.", icon: ShieldCheck },
    { title: "Eligible Donors", text: "Age, weight, and waiting time are checked before a donor is contacted.", icon: UserCheck },
    { title: "Secure Information", text: "Phone numbers stay hidden until a donor says yes.", icon: Lock },
    { title: "Fast Emergency Coordination", text: "Critical requests reach the best matching donors first.", icon: Zap },
    { title: "Easy Blood Request Management", text: "Create, track, and close requests from one dashboard.", icon: ClipboardList },
  ];

  return (
    <div>
      {/* ---------- Hero ---------- */}
      <section className="bg-mist">
        <div className="page-container grid items-center gap-10 py-14 md:grid-cols-2 md:py-20">
          <div>
            <h1 className="text-4xl font-bold leading-tight md:text-6xl">Donate Blood, Save Lives.</h1>
            <p className="mt-5 max-w-lg text-lg text-muted">Connect with people in need and become someone's reason to live.</p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/register?role=donor" className="btn-gold">Become a Donor</Link>
              <Link to="/register?role=hospital" className="btn-outline">Find Blood</Link>
            </div>
            <p className="mt-8 text-sm italic text-muted">Connecting Donors. Bridging Lives. Saving Hope.</p>
          </div>
          <HeroIllustration />
        </div>
      </section>

      {/* ---------- Statistics ---------- */}
      <section className="page-container -mt-8 pb-4" aria-label="Statistics">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statItems.map(function (item) {
            const Icon = item.icon;
            return (
              <div key={item.label} className="card flex items-center gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gold">
                  <Icon size={22} className="text-ink" />
                </span>
                <div>
                  <p className="font-heading text-3xl font-bold">{item.value}</p>
                  <p className="text-sm text-muted">{item.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="page-container py-16">
        <h2 className="text-center text-3xl font-bold">How It Works</h2>
        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {["Register as a donor.", "Receive compatible blood requests.", "Donate blood and save lives."].map(function (step, index) {
            return (
              <div key={step} className="text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-ink font-heading text-2xl font-bold text-gold">
                  {index + 1}
                </span>
                <p className="mt-4 text-lg font-semibold">{step}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ---------- Blood groups ---------- */}
      <section className="bg-mist py-16">
        <div className="page-container">
          <h2 className="text-center text-3xl font-bold">Blood Groups</h2>
          <p className="mt-2 text-center text-muted">Select a blood group to see who needs it right now.</p>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {bloodGroups.map(function (group) {
              return (
                <Link
                  key={group}
                  to={"/emergencies?bloodGroup=" + encodeURIComponent(group)}
                  className="rounded-2xl border border-gray-200 bg-white py-6 text-center font-heading text-3xl font-bold transition-colors hover:border-gold hover:bg-gold"
                >
                  {group}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------- Why choose DonorNexa ---------- */}
      <section className="bg-ink py-16 text-white">
        <div className="page-container">
          <h2 className="text-center text-3xl font-bold !text-white">Why Choose DonorNexa</h2>
          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {reasons.map(function (reason) {
              const Icon = reason.icon;
              return (
                <div key={reason.title} className="flex gap-4">
                  <Icon size={28} className="shrink-0 text-gold" />
                  <div>
                    <h3 className="text-lg font-semibold !text-white">{reason.title}</h3>
                    <p className="mt-1 text-sm text-gray-300">{reason.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------- Active emergency requests ---------- */}
      <section className="page-container py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold">Active Emergency Requests</h2>
            <p className="mt-1 text-muted">Patient names and donor phone numbers are never shown publicly.</p>
          </div>
          <Link to="/emergencies" className="btn-outline">View all emergencies</Link>
        </div>

        {loadingRequests ? (
          <Loader text="Loading emergency requests..." />
        ) : requests.length === 0 ? (
          <p className="mt-8 rounded-2xl bg-mist p-8 text-center text-muted">There are no active emergency requests right now.</p>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {requests.map(function (request) {
              return <EmergencyCard key={request._id} request={request} />;
            })}
          </div>
        )}
      </section>

      {/* ---------- Call to action ---------- */}
      <section className="bg-gold py-12">
        <div className="page-container flex flex-wrap items-center justify-between gap-6">
          <h2 className="text-2xl font-bold md:text-3xl">One donation can save up to three lives.</h2>
          <Link to="/register" className="btn-dark">Create your account</Link>
        </div>
      </section>
    </div>
  );
}

export default Home;
