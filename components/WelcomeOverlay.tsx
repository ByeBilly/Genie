import React, { useState, useEffect, useRef } from 'react';
import { useGoogleLogin } from '@react-oauth/google';

interface WelcomeOverlayProps {
    onLogin: (apiKey: string) => void;
}

const WelcomeOverlay: React.FC<WelcomeOverlayProps> = ({ onLogin }) => {
    const [apiKey, setApiKey] = useState('');
    const [hasPlayed, setHasPlayed] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        // Attempt to play audio on mount (may be blocked by browser policy until interaction)
        const playAudio = async () => {
            if (audioRef.current) {
                try {
                    await audioRef.current.play();
                    setHasPlayed(true);
                } catch (e) {
                    console.log("Autoplay prevented.");
                }
            }
        };
        playAudio();
    }, []);

    const login = useGoogleLogin({
        onSuccess: tokenResponse => {
            console.log("OAuth Success:", tokenResponse);
            // Ideally we exchange this for a session or use it directly. 
            // For Gemini API, we typically use the API Key flow, but an OAuth Token 
            // can be used with specific headers. 
            // For this demo, we will simulate the "fetch key" part or assume the user wants the Access Token.
            // NOTE: The Gemini SDK takes 'apiKey'. We might need to pass the access_token differently.
            // For now, let's treat the access_token as the key (it won't work directly without backend exchange usually, 
            // but this proves the AUTH flow works).
            onLogin(tokenResponse.access_token);
        },
        scope: 'https://www.googleapis.com/auth/generative-language.retriever', // Example scope
        onError: () => console.log("Login Failed"),
    });

    const handleManualLogin = () => {
        if (apiKey.trim().length > 10) onLogin(apiKey);
    };

    const handleOAuthClick = () => {
        // Check for Client ID before trying to open popup
        // @ts-ignore
        if (!import.meta.env.VITE_GOOGLE_CLIENT_ID) {
            alert("MISSING CLIENT ID: Please add VITE_GOOGLE_CLIENT_ID to .env.local to test Google Sign-In.");
            return;
        }
        login();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-br from-indigo-900 via-purple-900 to-black text-white">
            {/* Hidden Audio Player */}
            <audio ref={audioRef} src="/System Online.mp3" />

            <div className="max-w-md w-full p-8 bg-white/10 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl text-center relative overflow-hidden">
                {/* Decorative elements */}
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500"></div>

                <div className="mb-8 relative">
                    <div className="w-24 h-24 mx-auto bg-gradient-to-tr from-blue-400 to-purple-600 rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(59,130,246,0.5)] animate-pulse">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                        </svg>
                    </div>
                </div>

                <h1 className="text-3xl font-bold mb-2">GenieApp Loaded</h1>
                <p className="text-white/70 mb-8 text-sm leading-relaxed">
                    I am ready to grant your wishes. <br />
                    Please link your Google Account to activate my powers.
                </p>

                <div className="space-y-4">
                    {/* Placeholder for OAuth Button */}
                    <button
                        className="w-full py-3 px-4 bg-white hover:bg-gray-50 text-gray-900 rounded-xl font-bold flex items-center justify-center gap-3 transition-transform active:scale-95 shadow-lg group"
                        onClick={handleOAuthClick}
                    >
                        <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-6 h-6" alt="Google" />
                        <span>Sign in with Google</span>
                    </button>

                    <div className="relative py-2">
                        <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-white/10"></span></div>
                        <div className="relative flex justify-center text-xs uppercase"><span className="bg-transparent px-2 text-white/40">Or</span></div>
                    </div>

                    {/* Fallback Manual Input */}
                    <div className="group relative">
                        <input
                            type="password"
                            placeholder="Enter API Key Manually"
                            className="w-full p-3 bg-black/30 border border-white/10 rounded-xl text-sm focus:outline-none focus:border-white/50 text-center transition-colors"
                            value={apiKey}
                            onChange={(e) => setApiKey(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleManualLogin()}
                        />
                        <button
                            onClick={handleManualLogin}
                            className={`absolute right-2 top-2 p-1 text-white/50 hover:text-white transition-opacity ${apiKey.length > 5 ? 'opacity-100' : 'opacity-0'}`}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" /></svg>
                        </button>
                    </div>
                </div>

                <p className="mt-8 text-[10px] text-white/30">
                    By continuing, you agree to enable Gemini AI features.
                    <br />Keys are stored locally on your device.
                </p>
            </div>
        </div>
    );
};

export default WelcomeOverlay;
