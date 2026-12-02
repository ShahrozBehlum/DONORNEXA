import { Link } from "react-router-dom";
import { Droplet, Building2, HeartHandshake } from "lucide-react";

function About() {
  return (
    <div>
      <section className="bg-mist py-14">
        <div className="page-container">
          <h1 className="text-4xl font-bold">About DonorNexa</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            DonorNexa is a blood donor coordination portal. It helps hospitals find eligible donors quickly when a patient needs blood.
          </p>
        </div>
      </section>

      <section className="page-container grid gap-10 py-14 md:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold">Why blood donation matters</h2>
          <p className="mt-3 leading-relaxed text-muted">
            Blood cannot be made in a factory. It can only come from generous people. Patients in accidents, surgeries, childbirth, and diseases like thalassemia depend on donated blood, and the right blood group has to arrive in time.
          </p>
          <p className="mt-3 leading-relaxed text-muted">
            Today many families search for donors through phone calls and social media posts. This is slow, the same donors are called again and again, and private phone numbers are shared with strangers.
          </p>
        </div>
        <div>
          <h2 className="text-2xl font-bold">What DonorNexa does</h2>
          <p className="mt-3 leading-relaxed text-muted">
            Verified hospitals post a blood request. DonorNexa checks blood group compatibility and donor eligibility, ranks the best donors, and notifies them first. Donors can accept or decline in one click.
          </p>
          <p className="mt-3 leading-relaxed text-muted">
            A donor's phone number is shown to the hospital only after the donor accepts. Public visitors can see the blood group, city, urgency, and time left, but never any patient or donor details.
          </p>
        </div>
      </section>

      <section className="bg-ink py-14 text-white">
        <div className="page-container grid gap-8 md:grid-cols-3">
          <div className="flex gap-4">
            <Droplet size={28} className="shrink-0 text-gold" />
            <div>
              <h3 className="text-lg font-semibold !text-white">For donors</h3>
              <p className="mt-1 text-sm text-gray-300">Register once, choose when you are available, and respond to requests that match your blood group.</p>
            </div>
          </div>
          <div className="flex gap-4">
            <Building2 size={28} className="shrink-0 text-gold" />
            <div>
              <h3 className="text-lg font-semibold !text-white">For hospitals</h3>
              <p className="mt-1 text-sm text-gray-300">Get verified, raise requests, see ranked donors, and track every donation and your blood stock.</p>
            </div>
          </div>
          <div className="flex gap-4">
            <HeartHandshake size={28} className="shrink-0 text-gold" />
            <div>
              <h3 className="text-lg font-semibold !text-white">For the community</h3>
              <p className="mt-1 text-sm text-gray-300">A fair system that protects donors from fatigue and keeps every patient's need visible.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="page-container py-14 text-center">
        <h2 className="text-2xl font-bold">Ready to help?</h2>
        <div className="mt-6 flex flex-wrap justify-center gap-4">
          <Link to="/register?role=donor" className="btn-gold">Become a Donor</Link>
          <Link to="/emergencies" className="btn-outline">See active emergencies</Link>
        </div>
      </section>
    </div>
  );
}

export default About;
