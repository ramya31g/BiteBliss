import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Clock, Instagram, Facebook, Heart } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  return (
    <footer className="bg-[#4B2925] text-[#FCE8EF] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Column */}
          <div className="space-y-4">
            <BrandLogo size="lg" showTagline light />
            <p className="text-sm text-[#FCE8EF]/80 leading-relaxed">
              Handcrafted celebration cakes, artisan French pastries, and joyful desserts baked fresh every morning with love, real butter, and zero shortcuts.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href="#instagram-gallery"
                aria-label="Instagram"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-[#E9A9BE] flex items-center justify-center transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href="#contact"
                aria-label="Facebook"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-[#E9A9BE] flex items-center justify-center transition-colors"
              >
                <Facebook className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Quick Shop */}
          <div>
            <h4 className="font-display text-lg font-semibold text-white mb-4">Sweet Collections</h4>
            <ul className="space-y-2.5 text-sm text-[#FCE8EF]/80">
              <li><Link to="/cakes" className="hover:text-[#F8D7E5] transition-colors">All Celebration Cakes</Link></li>
              <li><Link to="/desserts" className="hover:text-[#F8D7E5] transition-colors">Artisan Desserts</Link></li>
              <li><Link to="/shop?category=eggless-cakes" className="hover:text-[#F8D7E5] transition-colors">Eggless Specials</Link></li>
              <li><Link to="/custom-cakes" className="hover:text-[#F8D7E5] transition-colors">Custom Couture Cakes</Link></li>
              <li><Link to="/offers" className="hover:text-[#F8D7E5] transition-colors">Today's Offers</Link></li>
            </ul>
          </div>

          {/* Customer Care */}
          <div>
            <h4 className="font-display text-lg font-semibold text-white mb-4">Customer Care</h4>
            <ul className="space-y-2.5 text-sm text-[#FCE8EF]/80">
              <li><Link to="/track-order" className="hover:text-[#F8D7E5] transition-colors">Track Your Order</Link></li>
              <li><Link to="/profile" className="hover:text-[#F8D7E5] transition-colors">My Orders & Addresses</Link></li>
              <li><Link to="/wishlist" className="hover:text-[#F8D7E5] transition-colors">Saved Wishlist</Link></li>
              <li><Link to="/about" className="hover:text-[#F8D7E5] transition-colors">Our Story</Link></li>
              <li><Link to="/contact" className="hover:text-[#F8D7E5] transition-colors">Contact Bakery</Link></li>
              <li><Link to="/login?role=admin" className="hover:text-[#F8D7E5] transition-colors">Admin Portal</Link></li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h4 className="font-display text-lg font-semibold text-white mb-4">Visit Our Bakery</h4>
            <ul className="space-y-3 text-sm text-[#FCE8EF]/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#F8D7E5] shrink-0 mt-0.5" />
                <span>18 Blossom Lane, Bandra West, Mumbai, Maharashtra 400050</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#F8D7E5] shrink-0" />
                <span>+91 98200 45678</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#F8D7E5] shrink-0" />
                <span>hello@bitebliss.in</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[#F8D7E5] shrink-0" />
                <span>Daily: 9:00 AM – 10:30 PM</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/15 mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#FCE8EF]/70">
          <p>© {new Date().getFullYear()} BiteBliss Artisan Bakery. All rights reserved.</p>
          <p className="inline-flex items-center gap-1">
            Baked with <Heart className="w-3.5 h-3.5 fill-[#E9A9BE] text-[#E9A9BE]" /> for your sweetest celebrations.
          </p>
        </div>
      </div>
    </footer>
  );
}
