import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FaCheckCircle, FaStar, FaUserShield, FaHandshake } from 'react-icons/fa';
import dashboardImg from '../Assets/dummy_dashboard.png';
import cloudHeroImg from '../Assets/cloud-hero.jpg';
import logo from '../Assets/jba-logo.png';

export default function Landing() {
    const [isScrolled, setIsScrolled] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 20);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <div className="font-sans text-gray-900 bg-white">
            {/* Navbar */}
            <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? 'bg-white/70 backdrop-blur-md border-b border-gray-100 py-3' : 'bg-transparent py-5'}`}>
                <div className="max-w-7xl mx-auto px-4 md:px-8 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <img src={logo} alt="JBA Logo" className="w-12 h-12 rounded-3xl" />
                        <span className="text-xl font-bold tracking-tight hidden md:block">Jain Bandhu Associate</span>
                    </div>

                    <div className="hidden bg-white backdrop-blur-sm border border-white/60 px-4 py-1.5 rounded-full md:flex items-center gap-8 font-medium text-sm text-gray-600">
                        <a href="#services" className="hover:text-white transition-colors hover:bg-gray-400 px-2 py-1 rounded-full">Services</a>
                        <a href="#process" className="hover:text-white transition-colors hover:bg-gray-400 px-2 py-1 rounded-full">Process</a>
                        <a href="#contact" className="hover:text-white transition-colors hover:bg-gray-400 px-2 py-1 rounded-full">Contact</a>
                    </div>

                    <div className="flex items-center bg-white backdrop-blur-sm border border-white/60 px-4 py-1.5 rounded-full hover:bg-transparent gap-4">
                        <Link to="/login" className="text-sm px-2 py-1 rounded-full font-semibold hover:text-white text-gray-600 transition-colors">Log in</Link>
                        {/* <Link to="/signup" className="text-sm font-semibold bg-black text-white px-5 py-2.5 rounded-full hover:bg-gray-800 transition-all active:scale-95">
                            Sign up
                        </Link> */}
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <section className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden">
                {/* Background Image */}
                <div className="absolute inset-0">
                    <img src={cloudHeroImg} alt="Cloud Background" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-white/30"></div>
                </div>

                <div className="max-w-7xl mx-auto px-4 md:px-8 text-center relative z-10">
                    <div className="inline-flex items-center gap-2 bg-white/50 backdrop-blur-sm border border-white/60 px-4 py-1.5 rounded-full mb-8 shadow-sm animate-fade-in-up">
                        <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
                        <span className="text-sm font-medium text-gray-600">Fast & Secure ITR Service</span>
                    </div>

                    <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-[#1A1615] mb-6 leading-[1.1] max-w-4xl mx-auto">
                        Simplifying Income Tax <br /> Returns for Everyone
                    </h1>

                    <p className="text-xl text-gray-800 max-w-2xl mx-auto mb-10 leading-relaxed font-medium">
                        Jain Bandhu Associate connects you with expert agents for hassle-free ITR filing.
                        Our vetted agents handle the process, verified by our expert team.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-20">
                        <a href="#contact" className="w-full sm:w-auto px-8 py-4 bg-[#1A1615] text-white rounded-full font-semibold text-lg hover:bg-black hover:scale-105 transition-all shadow-xl shadow-blue-900/10">
                            Connect with an Agent
                        </a>
                        {/* <button className="w-full sm:w-auto px-8 py-4 bg-white/80 backdrop-blur text-gray-800 rounded-full font-semibold text-lg hover:bg-white transition-all border border-white/50 shadow-lg shadow-gray-200/50 flex items-center justify-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-xs">ℹ️</span>
                            How it Works
                        </button> */}
                    </div>
                </div>

                {/* Dashboard Image */}
                <div className="max-w-6xl mx-auto px-4 md:px-8 relative z-20 -mb-32 md:-mb-48">
                    <div className="relative rounded-2xl md:rounded-[2rem] overflow-hidden shadow-2xl bg-white animate-float border-[8px] border-white/40">
                        <img
                            src={dashboardImg}
                            alt="Dashboard Preview"
                            className="w-full h-auto object-cover block"
                        />
                        <div className="absolute inset-0 bg-gradient-to-tr from-white/10 to-transparent pointer-events-none"></div>
                    </div>
                </div>
            </section>

            {/* Trusted By Section */}
            {/* <section className="pt-40 md:pt-60 pb-20 bg-white">
                <div className="max-w-7xl mx-auto px-4 md:px-8 text-center">
                    <p className="text-sm font-semibold text-gray-500 uppercase tracking-widest mb-10">Trusted by 10,000+ happy taxpayers</p>
                    <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16 opacity-60 grayscale font-bold text-2xl text-gray-400">
                        <span>ITR-1</span>
                        <span>ITR-2</span>
                        <span>ITR-3</span>
                        <span>ITR-4</span>
                        <span>Business Returns</span>
                    </div>
                </div>
            </section> */}

            {/* Features Section */}
            <section className="py-20 md:py-32 bg-gray-50/50 overflow-hidden" id="process">
                <div className="max-w-7xl mx-auto px-4 md:px-8 space-y-24 md:space-y-32">

                    {/* Feature 1 */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-24 items-center">
                        <div className="order-2 md:order-1 relative">
                            <div className="absolute -inset-4 bg-purple-200/30 rounded-full blur-3xl -z-10"></div>
                            <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100 rotate-2 hover:rotate-0 transition-transform duration-500">
                                <div className="flex gap-4 mb-6">
                                    <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center text-purple-600 text-xl">
                                        <FaHandshake />
                                    </div>
                                    <div>
                                        <div className="h-4 w-32 bg-gray-100 rounded mb-2"></div>
                                        <div className="h-3 w-20 bg-gray-100 rounded"></div>
                                    </div>
                                </div>
                                <div className="space-y-3">
                                    <div className="p-3 bg-gray-50 rounded border border-gray-100 text-sm text-gray-600">
                                        Agent received your documents
                                    </div>
                                    <div className="p-3 bg-green-50 rounded border border-green-100 text-sm text-green-700 font-medium">
                                        Filing processed by Expert
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="order-1 md:order-2">
                            <div className="inline-block px-4 py-1.5 bg-purple-100 text-purple-700 rounded-full text-sm font-semibold mb-6">
                                Expert Agent Assistance
                            </div>
                            <h2 className="text-4xl md:text-5xl font-bold mb-6 text-gray-900">Personalized Service via Agents</h2>
                            <p className="text-lg text-gray-600 mb-8 leading-relaxed">
                                You don't need to navigate complex forms alone. Contact our verified agents, provide your details, and they will handle the filing process on your behalf.
                            </p>
                            <ul className="space-y-4">
                                {['Verified Agents Network', 'Secure Document Handover', 'Expert Consultation'].map(item => (
                                    <li key={item} className="flex items-center gap-3 text-gray-700 font-medium">
                                        <FaCheckCircle className="text-purple-500" /> {item}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>

                    {/* Feature 2 */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-24 items-center">
                        <div>
                            <div className="inline-block px-4 py-1.5 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold mb-6">
                                Secure Workflow
                            </div>
                            <h2 className="text-4xl md:text-5xl font-bold mb-6 text-gray-900">Double-Checked for Accuracy</h2>
                            <p className="text-lg text-gray-600 mb-8 leading-relaxed">
                                Once an agent files your return, it goes through a strict verification process by our Superadmins. We ensure everything is accurate before final submission.
                            </p>
                            <ul className="space-y-4">
                                {['Agent -> Superadmin Verification', 'Error-Free Filing', 'Real-time Status Updates'].map(item => (
                                    <li key={item} className="flex items-center gap-3 text-gray-700 font-medium">
                                        <FaCheckCircle className="text-blue-500" /> {item}
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <div className="relative">
                            <div className="absolute -inset-4 bg-blue-200/30 rounded-full blur-3xl -z-10"></div>
                            <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100 -rotate-2 hover:rotate-0 transition-transform duration-500">
                                <div className="flex items-center justify-between mb-6">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600"><FaUserShield /></div>
                                        <div>
                                            <div className="font-bold text-gray-800">Superadmin Review</div>
                                            <div className="text-xs text-gray-500">Pending Approval</div>
                                        </div>
                                    </div>
                                    <span className="px-2 py-1 bg-yellow-100 text-yellow-700 text-xs rounded-full">In Progress</span>
                                </div>
                                <div className="space-y-4 border-l-2 border-gray-100 pl-4">
                                    <div className="relative">
                                        <div className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-green-500 ring-4 ring-white"></div>
                                        <div className="text-sm font-medium text-gray-800">Agent Drafts ITR</div>
                                        <div className="text-xs text-gray-500">Completed</div>
                                    </div>
                                    <div className="relative">
                                        <div className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-blue-500 ring-4 ring-white"></div>
                                        <div className="text-sm font-medium text-gray-800">Superadmin Verification</div>
                                        <div className="text-xs text-gray-500">Current Step</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>
            </section>

            {/* Testimonials */}
            <section className="py-20 bg-white" id="testimonials">
                <div className="max-w-7xl mx-auto px-4 md:px-8">
                    <h2 className="text-3xl md:text-5xl font-bold text-center mb-16">Trusted by businesses <br /> and individuals</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {[
                            { name: "Rahul Sharma", role: "Business Owner", text: "Finding an agent through Jain Bandhu Associate made my tax filing so easy. No stress at all." },
                            { name: "Priya V.", role: "Salaried Employee", text: "I love the process. The agent handled everything, and I got notified when it was verified." },
                            { name: "Amit Kumar", role: "Freelancer", text: "Professional and fast. The double verification gives me peace of mind about my returns." }
                        ].map((t, i) => (
                            <div key={i} className="p-8 rounded-2xl bg-gray-50 border border-gray-100 hover:shadow-lg transition-shadow">
                                <div className="flex gap-1 text-yellow-400 mb-4">
                                    {[...Array(5)].map((_, i) => <FaStar key={i} />)}
                                </div>
                                <p className="text-gray-700 mb-6 text-lg leading-relaxed">"{t.text}"</p>
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-200 to-gray-300"></div>
                                    <div>
                                        <div className="font-bold text-gray-900">{t.name}</div>
                                        <div className="text-sm text-gray-500">{t.role}</div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA Footer */}
            <section className="py-20 md:py-32" id="contact">
                <div className="max-w-5xl mx-auto px-4 md:px-8 text-center">
                    <div className="bg-[#1A1615] rounded-3xl p-12 md:p-20 text-white shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
                        <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl -ml-32 -mb-32"></div>

                        <h2 className="text-4xl md:text-6xl font-bold mb-8 relative z-10">Ready to file your ITR?</h2>
                        <p className="text-xl text-gray-400 mb-10 max-w-2xl mx-auto relative z-10">
                            Contact a Jain Bandhu Associate agent today and experience the easiest tax filing service.
                        </p>
                        <div className="flex flex-col sm:flex-row justify-center gap-4 relative z-10">
                            <Link to="/login" className="px-8 py-4 bg-white text-black rounded-full font-bold text-lg hover:bg-gray-100 transition-colors">
                                Find an Agent
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* Footer Links */}
            <footer className="bg-white border-t border-gray-100 py-12 md:py-20">
                <div className="max-w-7xl mx-auto px-4 md:px-8 grid grid-cols-2 md:grid-cols-4 gap-8">
                    <div className="col-span-2 md:col-span-1">
                        <div className="flex items-center gap-2 mb-4">
                            <img src={logo} alt="JBA Logo" className="w-8 h-8 rounded-lg" />
                            <span className="font-bold text-lg">Jain Bandhu Associate</span>
                        </div>
                        <p className="text-gray-500 text-sm">© 2026 Jain Bandhu Associate.<br />Your Trusted Tax Partner.</p>
                    </div>
                    <div>
                        <h4 className="font-bold mb-4">Services</h4>
                        <ul className="space-y-2 text-sm text-gray-600">
                            <li><a href="#" className="hover:text-black">ITR Filing</a></li>
                            <li><a href="#" className="hover:text-black">GST Registration</a></li>
                            <li><a href="#" className="hover:text-black">Tax Consultation</a></li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="font-bold mb-4">Company</h4>
                        <ul className="space-y-2 text-sm text-gray-600">
                            <li><a href="#" className="hover:text-black">About Us</a></li>
                            <li><a href="#" className="hover:text-black">Our Agents</a></li>
                            <li><a href="#" className="hover:text-black">Contact</a></li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="font-bold mb-4">Support</h4>
                        <ul className="space-y-2 text-sm text-gray-600">
                            <li><a href="#" className="hover:text-black">Help Center</a></li>
                            <li><a href="#" className="hover:text-black">Privacy Policy</a></li>
                        </ul>
                    </div>
                </div>
            </footer>
        </div>
    );
}