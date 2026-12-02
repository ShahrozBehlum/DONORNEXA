import { Link } from "react-router-dom";
import { Droplet, Mail, Phone, MapPin, Facebook, Twitter, Instagram, Linkedin } from "lucide-react";

function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-ink text-gray-300">
      <div className="page-container grid gap-10 py-12 md:grid-cols-3">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold">
              <Droplet size={20} className="text-ink" />
            </span>
            <span className="font-heading text-xl font-bold text-white">DonorNexa</span>
          </div>
          <p className="text-sm leading-relaxed">
            DonorNexa connects eligible blood donors with verified hospitals during emergencies, so the right blood reaches the right patient in time.
          </p>
          <p className="mt-3 text-sm italic text-gold">Connecting Donors. Bridging Lives. Saving Hope.</p>
        </div>

        <div>
          <h3 className="mb-3 font-heading text-lg text-white">Quick Links</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/" className="hover:text-gold">Home</Link></li>
            <li><Link to="/about" className="hover:text-gold">About</Link></li>
            <li><Link to="/emergencies" className="hover:text-gold">Active Emergencies</Link></li>
            <li><Link to="/contact" className="hover:text-gold">Contact</Link></li>
            <li><Link to="/login" className="hover:text-gold">Login</Link></li>
            <li><Link to="/register" className="hover:text-gold">Register</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 font-heading text-lg text-white">Contact Information</h3>
          <ul className="space-y-2 text-sm">
            <li className="flex items-center gap-2"><MapPin size={16} className="text-gold" /> Hyderabad, Sindh, Pakistan</li>
            <li className="flex items-center gap-2"><Phone size={16} className="text-gold" /> 0300-0000000</li>
            <li className="flex items-center gap-2"><Mail size={16} className="text-gold" /> support@donornexa.pk</li>
          </ul>
          <div className="mt-4 flex gap-3">
            <a href="https://facebook.com" aria-label="Facebook" className="rounded-full bg-gray-800 p-2 hover:bg-gold hover:text-ink"><Facebook size={18} /></a>
            <a href="https://twitter.com" aria-label="Twitter" className="rounded-full bg-gray-800 p-2 hover:bg-gold hover:text-ink"><Twitter size={18} /></a>
            <a href="https://instagram.com" aria-label="Instagram" className="rounded-full bg-gray-800 p-2 hover:bg-gold hover:text-ink"><Instagram size={18} /></a>
            <a href="https://linkedin.com" aria-label="LinkedIn" className="rounded-full bg-gray-800 p-2 hover:bg-gold hover:text-ink"><Linkedin size={18} /></a>
          </div>
        </div>
      </div>

      <div className="border-t border-gray-800 py-4 text-center text-sm">
        &copy; {year} DonorNexa. All rights reserved.
      </div>
    </footer>
  );
}

export default Footer;
