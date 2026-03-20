import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  APIProvider, 
  Map, 
  AdvancedMarker, 
  InfoWindow, 
  useMap, 
  useMapsLibrary 
} from '@vis.gl/react-google-maps';
import { 
  MessageSquare, 
  Send, 
  MapPin, 
  X, 
  ChevronRight, 
  ChevronLeft,
  Loader2,
  Navigation,
  Globe,
  Heart,
  Star,
  Sun,
  Moon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { sendMessage, ChatMessage, summarizeReviews } from './services/gemini';

const API_KEY = process.env.GOOGLE_MAPS_PLATFORM_KEY || '';
const hasValidKey = Boolean(API_KEY) && API_KEY !== 'YOUR_API_KEY';
const DEFAULT_CENTER = { lat: 37.42, lng: -122.08 };

// --- Components ---

const SplashScreen = ({ isDarkMode }: { isDarkMode: boolean }) => (
  <div id="splash-screen" className={`flex items-center justify-center h-screen font-sans p-6 transition-colors duration-300 ${isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
    <div className={`max-w-lg w-full rounded-3xl shadow-2xl p-8 border transition-all duration-300 ${isDarkMode ? 'bg-slate-900 border-slate-800 shadow-indigo-500/10' : 'bg-white border-slate-200'}`}>
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-indigo-600 rounded-2xl text-white shadow-lg shadow-indigo-500/30">
          <MapPin size={32} />
        </div>
        <h1 className="text-3xl font-bold tracking-tight">GeoChat AI</h1>
      </div>
      
      <div className="space-y-6">
        <div className={`p-4 rounded-2xl border transition-colors duration-300 ${isDarkMode ? 'bg-amber-900/20 border-amber-900/30' : 'bg-amber-50 border-amber-200'}`}>
          <h2 className={`text-lg font-semibold mb-2 ${isDarkMode ? 'text-amber-400' : 'text-amber-900'}`}>Google Haritalar API Anahtarı Gerekli</h2>
          <p className={`text-sm ${isDarkMode ? 'text-amber-200/70' : 'text-amber-800'}`}>Etkileşimli harita özelliklerini etkinleştirmek için lütfen Google Haritalar API anahtarınızı ekleyin.</p>
        </div>

        <div className={`space-y-4 transition-colors duration-300 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
          <p className="font-medium">Şu adımları izleyin:</p>
          <ol className="list-decimal list-inside space-y-3 text-sm">
            <li>API Anahtarı Alın: <a href="https://console.cloud.google.com/google/maps-apis/credentials" target="_blank" rel="noopener" className="text-indigo-400 hover:underline font-semibold">Google Cloud Console</a></li>
            <li><strong>Ayarlar</strong>'ı açın (⚙️ dişli simgesi, sağ üstte)</li>
            <li><strong>Secrets</strong> (Sırlar) sekmesini seçin</li>
            <li>İsim olarak <code>GOOGLE_MAPS_PLATFORM_KEY</code> ekleyin</li>
            <li>API anahtarınızı değer olarak yapıştırın ve <strong>Enter</strong>'a basın</li>
          </ol>
        </div>

        <p className={`text-xs italic transition-colors duration-300 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>Anahtar eklendiğinde uygulama otomatik olarak yeniden oluşturulacaktır.</p>
      </div>
    </div>
  </div>
);

const ChatInterface = ({ 
  messages, 
  onSendMessage, 
  isLoading, 
  currentLocation,
  favorites,
  onFavoriteClick,
  onToggleFavorite,
  isDarkMode
}: { 
  messages: ChatMessage[], 
  onSendMessage: (text: string) => void, 
  isLoading: boolean,
  currentLocation: { lat: number, lng: number } | null,
  favorites: { id: string, position: { lat: number, lng: number }, title: string, photoUrl?: string }[],
  onFavoriteClick: (place: { id: string, position: { lat: number, lng: number }, title: string, photoUrl?: string }) => void,
  onToggleFavorite: (place: { id: string, position: { lat: number, lng: number }, title: string, photoUrl?: string }) => void,
  isDarkMode: boolean
}) => {
  const [input, setInput] = useState('');
  const [activeTab, setActiveTab] = useState<'chat' | 'favorites'>('chat');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onSendMessage(input);
      setInput('');
    }
  };

  return (
    <div className={`flex flex-col h-full backdrop-blur-md border-l shadow-2xl overflow-hidden transition-colors duration-300 ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white/90 border-slate-200'}`}>
      <div className={`p-4 border-b flex items-center justify-between transition-colors duration-300 ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
        <div className="flex items-center gap-2">
          <MessageSquare size={20} className="text-indigo-500" />
          <h2 className={`font-semibold transition-colors duration-300 ${isDarkMode ? 'text-slate-100' : 'text-slate-800'}`}>GeoChat Assistant</h2>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => (window as any).handleClearAll?.()}
            className={`p-1.5 rounded-lg transition-colors ${isDarkMode ? 'hover:bg-slate-800 text-slate-500 hover:text-rose-400' : 'hover:bg-slate-100 text-slate-400 hover:text-rose-500'}`}
            title="Clear All"
          >
            <X size={16} />
          </button>
          {currentLocation && (
            <div id="location-badge" className={`flex items-center gap-1 text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded-full transition-colors duration-300 ${isDarkMode ? 'text-slate-500 bg-slate-800' : 'text-slate-400 bg-slate-50'}`}>
              <Navigation size={10} />
              Konum Belirlendi
            </div>
          )}
        </div>
      </div>

      <div className={`flex border-b transition-colors duration-300 ${isDarkMode ? 'border-slate-800 bg-slate-800/30' : 'border-slate-100 bg-slate-50/50'}`}>
        <button 
          onClick={() => setActiveTab('chat')}
          className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
            activeTab === 'chat' 
              ? 'text-indigo-500 border-indigo-500 bg-white/5' 
              : isDarkMode ? 'text-slate-500 border-transparent hover:text-slate-300' : 'text-slate-400 border-transparent hover:text-slate-600'
          }`}
        >
          Sohbet
        </button>
        <button 
          onClick={() => setActiveTab('favorites')}
          className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
            activeTab === 'favorites' 
              ? 'text-indigo-500 border-indigo-500 bg-white/5' 
              : isDarkMode ? 'text-slate-500 border-transparent hover:text-slate-300' : 'text-slate-400 border-transparent hover:text-slate-600'
          }`}
        >
          Favoriler ({favorites.length})
        </button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth">
        {activeTab === 'chat' ? (
          <>
            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors duration-300 ${isDarkMode ? 'bg-slate-800 text-slate-600' : 'bg-slate-50 text-slate-300'}`}>
                  <Globe size={32} />
                </div>
                <div>
                  <p className={`font-medium transition-colors duration-300 ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>Welcome to GeoChat AI</p>
                  <p className={`text-sm transition-colors duration-300 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>Ask me about nearby places, landmarks, or travel tips!</p>
                </div>
              </div>
            )}
            
            {messages.map((msg, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[85%] p-3 rounded-2xl shadow-sm transition-colors duration-300 ${
                  msg.role === 'user' 
                    ? 'bg-indigo-600 text-white rounded-tr-none shadow-indigo-500/20' 
                    : isDarkMode 
                      ? 'bg-slate-800 border border-slate-700 text-slate-200 rounded-tl-none' 
                      : 'bg-white border border-slate-100 text-slate-800 rounded-tl-none'
                }`}>
                  <div className={`prose prose-sm max-w-none ${isDarkMode ? 'prose-invert text-slate-200' : 'prose-slate'}`}>
                    <Markdown>{msg.text}</Markdown>
                  </div>
                  
                  {msg.groundingLinks && msg.groundingLinks.length > 0 && (
                    <div className={`mt-3 pt-3 border-t space-y-1 transition-colors duration-300 ${isDarkMode ? 'border-slate-700' : 'border-slate-100'}`}>
                      <p className={`text-[10px] font-bold uppercase tracking-widest mb-1 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>Sources</p>
                      {msg.groundingLinks.map((link, li) => (
                        <a 
                          key={li} 
                          href={link.uri} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 text-[11px] text-indigo-400 hover:text-indigo-300 transition-colors truncate"
                        >
                          <Globe size={12} />
                          {link.title}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
            
            {isLoading && (
              <div className="flex justify-start">
                <div className={`p-4 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-2 transition-colors duration-300 ${isDarkMode ? 'bg-slate-800 border border-slate-700' : 'bg-white border border-slate-100'}`}>
                  <Loader2 size={16} className="animate-spin text-indigo-500" />
                  <span className={`text-xs font-medium ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>Thinking...</span>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="space-y-3">
            {favorites.length === 0 ? (
              <div className="py-12 text-center">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3 transition-colors duration-300 ${isDarkMode ? 'bg-slate-800 text-slate-600' : 'bg-slate-50 text-slate-300'}`}>
                  <Heart size={24} />
                </div>
                <p className={`text-sm transition-colors duration-300 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>Henüz favori mekanınız yok.</p>
              </div>
            ) : (
              favorites.map(fav => (
                <motion.div 
                  key={fav.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={`group p-3 rounded-xl shadow-sm transition-all flex items-center justify-between border ${
                    isDarkMode 
                      ? 'bg-slate-800 border-slate-700 hover:border-indigo-500/50' 
                      : 'bg-white border-slate-100 hover:border-indigo-200'
                  }`}
                >
                  <button 
                    onClick={() => onFavoriteClick(fav)}
                    className="flex-1 text-left flex items-center gap-3"
                  >
                    <div className={`p-2 rounded-lg transition-colors ${isDarkMode ? 'bg-rose-900/30 text-rose-400 group-hover:bg-rose-500 group-hover:text-white' : 'bg-rose-50 text-rose-500 group-hover:bg-rose-500 group-hover:text-white'}`}>
                      <MapPin size={16} />
                    </div>
                    <div>
                      <p className={`text-sm font-bold transition-colors ${isDarkMode ? 'text-slate-200 group-hover:text-indigo-400' : 'text-slate-800 group-hover:text-indigo-600'}`}>{fav.title}</p>
                      <p className={`text-[10px] uppercase tracking-wider font-bold ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>Haritada Göster</p>
                    </div>
                  </button>
                  <button 
                    onClick={() => onToggleFavorite(fav)}
                    className={`p-2 rounded-lg transition-colors ${isDarkMode ? 'text-rose-400 hover:bg-rose-900/30' : 'text-rose-500 hover:bg-rose-50'}`}
                  >
                    <Heart size={16} fill="currentColor" />
                  </button>
                </motion.div>
              ))
            )}
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className={`p-4 border-t transition-colors duration-300 ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
        <div className="relative">
          <input 
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about a location..."
            className={`w-full pl-4 pr-12 py-3 rounded-xl border focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all duration-300 text-sm ${
              isDarkMode 
                ? 'bg-slate-800 border-slate-700 text-slate-100 placeholder-slate-500' 
                : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'
            }`}
          />
          <button 
            type="submit"
            disabled={!input.trim() || isLoading}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 transition-colors shadow-md shadow-indigo-500/20"
          >
            {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          </button>
        </div>
      </form>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [userLocation, setUserLocation] = useState<{ lat: number, lng: number } | null>(null);
  const [mapCenter, setMapCenter] = useState<{ lat: number, lng: number }>(DEFAULT_CENTER);
  const [zoom, setZoom] = useState(13);
  const [markers, setMarkers] = useState<{ id: string, position: { lat: number, lng: number }, title: string, photoUrl?: string }[]>([]);
  const [selectedMarker, setSelectedMarker] = useState<{ id: string, position: { lat: number, lng: number }, title: string, photoUrl?: string } | null>(null);
  const [routeInfo, setRouteInfo] = useState<{ distance: string, duration: string } | null>(null);
  const [reviewSummary, setReviewSummary] = useState<string | null>(null);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem('geochat_darkmode');
    return saved ? JSON.parse(saved) : false;
  });
  const [favorites, setFavorites] = useState<{ id: string, position: { lat: number, lng: number }, title: string, photoUrl?: string }[]>(() => {
    const saved = localStorage.getItem('geochat_favorites');
    return saved ? JSON.parse(saved) : [];
  });
  
  useEffect(() => {
    localStorage.setItem('geochat_favorites', JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem('geochat_darkmode', JSON.stringify(isDarkMode));
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const toggleFavorite = useCallback((place: { id: string, position: { lat: number, lng: number }, title: string, photoUrl?: string }) => {
    setFavorites(prev => {
      const isFav = prev.some(f => f.id === place.id);
      if (isFav) {
        return prev.filter(f => f.id !== place.id);
      } else {
        return [...prev, place];
      }
    });
  }, []);

  const placesLib = useMapsLibrary('places');
  const map = useMap();
  const directionsRendererRef = useRef<google.maps.DirectionsRenderer | null>(null);

  const handleSummarizeReviews = useCallback(async (placeId: string, placeName: string) => {
    if (!map || !placesLib) return;
    
    setIsSummarizing(true);
    setReviewSummary(null);
    
    const service = new google.maps.places.PlacesService(map);
    service.getDetails({ placeId, fields: ['reviews'] }, async (place, status) => {
      if (status === google.maps.places.PlacesServiceStatus.OK && place?.reviews) {
        const reviewTexts = place.reviews.map(r => r.text).filter(Boolean) as string[];
        if (reviewTexts.length > 0) {
          const summary = await summarizeReviews(placeName, reviewTexts);
          setReviewSummary(summary);
        } else {
          setReviewSummary("Bu mekan için henüz yorum bulunmuyor.");
        }
      } else {
        setReviewSummary("Yorumlar alınamadı.");
      }
      setIsSummarizing(false);
    });
  }, [map, placesLib]);

  const handleClearAll = useCallback(() => {
    setMessages([]);
    setMarkers([]);
    setSelectedMarker(null);
    setReviewSummary(null);
    if (directionsRendererRef.current) {
      directionsRendererRef.current.setMap(null);
      directionsRendererRef.current = null;
    }
    setRouteInfo(null);
  }, []);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc = { lat: position.coords.latitude, lng: position.coords.longitude };
          setUserLocation(loc);
          setMapCenter(loc);
        },
        () => console.log('Geolocation permission denied')
      );
    }
  }, []);

  const handleDrawRoute = useCallback(async (destination: { lat: number, lng: number }) => {
    if (!userLocation || !map) return;

    // Clear previous route
    if (directionsRendererRef.current) {
      directionsRendererRef.current.setMap(null);
      directionsRendererRef.current = null;
    }
    setRouteInfo(null);

    const directionsService = new google.maps.DirectionsService();
    const directionsRenderer = new google.maps.DirectionsRenderer({
      map: map,
      suppressMarkers: true,
      polylineOptions: {
        strokeColor: '#4F46E5',
        strokeWeight: 6,
        strokeOpacity: 0.8
      }
    });
    directionsRendererRef.current = directionsRenderer;

    try {
      directionsService.route(
        {
          origin: userLocation,
          destination: destination,
          travelMode: google.maps.TravelMode.DRIVING
        },
        (result, status) => {
          if (status === google.maps.DirectionsStatus.OK && result) {
            directionsRenderer.setDirections(result);
            const route = result.routes[0];
            if (route && route.legs[0]) {
              setRouteInfo({
                distance: route.legs[0].distance?.text || '',
                duration: route.legs[0].duration?.text || ''
              });
            }
          } else {
            console.error('Directions request failed due to ' + status);
          }
        }
      );
    } catch (error) {
      console.error('Route calculation error:', error);
    }
  }, [userLocation, map]);

  const handleSendMessage = async (text: string) => {
    const userMsg: ChatMessage = { role: 'user', text };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const result = await sendMessage(text, messages, userLocation || undefined);
      const modelMsg: ChatMessage = { 
        role: 'model', 
        text: result.text, 
        groundingLinks: result.groundingLinks,
        markers: result.markers
      };
      setMessages(prev => [...prev, modelMsg]);

      // Update markers if provided by AI
      if (result.markers && result.markers.length > 0) {
        setMarkers(result.markers);
      } else if (result.groundingLinks && result.groundingLinks.length > 0 && placesLib && map) {
        // Resolve grounding links to markers using Classic Places API (more likely to be enabled)
        const service = new google.maps.places.PlacesService(map);
        
        // Use a temporary array to avoid multiple state updates and flickering
        const newMarkers: any[] = [];
        let processedCount = 0;

        result.groundingLinks.forEach((link) => {
          const onComplete = (marker: any) => {
            if (marker) newMarkers.push(marker);
            processedCount++;
            if (processedCount === result.groundingLinks!.length) {
              setMarkers(newMarkers);
              // Manual focus if needed
              if (newMarkers.length === 1) {
                map.panTo(newMarkers[0].position);
                map.setZoom(15);
              } else if (newMarkers.length > 1) {
                const bounds = new google.maps.LatLngBounds();
                newMarkers.forEach(m => bounds.extend(m.position));
                map.fitBounds(bounds, 100);
              }
            }
          };

          if (link.placeId) {
            service.getDetails({ placeId: link.placeId, fields: ['name', 'geometry', 'place_id', 'photos'] }, (place, status) => {
              if (status === google.maps.places.PlacesServiceStatus.OK && place && place.geometry?.location) {
                const loc = place.geometry.location;
                const photoUrl = place.photos && place.photos.length > 0 
                  ? place.photos[0].getUrl({ maxWidth: 400 }) 
                  : undefined;

                onComplete({
                  id: place.place_id || Math.random().toString(),
                  position: { lat: loc.lat(), lng: loc.lng() },
                  title: place.name || link.title,
                  photoUrl
                });
              } else {
                onComplete(null);
              }
            });
          } else if (link.title) {
            // Re-add locationBias but based on map center to prefer visible area
            const request = {
              query: link.title,
              fields: ['name', 'geometry', 'place_id', 'photos'],
              locationBias: map.getCenter()
            };

            service.findPlaceFromQuery(request, (results, status) => {
              if (status === google.maps.places.PlacesServiceStatus.OK && results && results[0] && results[0].geometry?.location) {
                const loc = results[0].geometry.location;
                const photoUrl = results[0].photos && results[0].photos.length > 0 
                  ? results[0].photos[0].getUrl({ maxWidth: 400 }) 
                  : undefined;

                onComplete({
                  id: results[0].place_id || Math.random().toString(),
                  position: { lat: loc.lat(), lng: loc.lng() },
                  title: results[0].name || link.title,
                  photoUrl
                });
              } else {
                onComplete(null);
              }
            });
          } else {
            onComplete(null);
          }
        });
      }

    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => [...prev, { role: 'model', text: 'Üzgünüm, bir hata oluştu. Lütfen tekrar deneyin.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    (window as any).handleClearAll = handleClearAll;
    return () => { delete (window as any).handleClearAll; };
  }, [handleClearAll]);

  if (!hasValidKey) return <SplashScreen isDarkMode={isDarkMode} />;

  return (
    <div className={`relative h-screen w-screen overflow-hidden font-sans transition-colors duration-300 ${isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <div id="theme-toggle" className="absolute top-4 right-4 z-50 flex gap-2">
        <button
          id="theme-toggle-btn"
          onClick={() => setIsDarkMode(!isDarkMode)}
          className={`p-3 rounded-2xl shadow-lg backdrop-blur-md transition-all duration-300 border ${
            isDarkMode 
              ? 'bg-slate-800/80 border-slate-700 text-amber-400 hover:bg-slate-700' 
              : 'bg-white/80 border-slate-200 text-slate-600 hover:bg-white'
          }`}
          title={isDarkMode ? 'Açık Mod' : 'Koyu Mod'}
        >
          {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </div>

      <div className="absolute inset-0 z-0">
        <Map
          defaultCenter={DEFAULT_CENTER}
          defaultZoom={13}
          onCenterChanged={(e) => setMapCenter(e.detail.center)}
          onZoomChanged={(e) => setZoom(e.detail.zoom)}
          mapId="DEMO_MAP_ID"
          // @ts-ignore
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          disableDefaultUI={true}
          style={{ width: '100%', height: '100%' }}
        >
            {userLocation && (
              <AdvancedMarker position={userLocation}>
                <div className="relative flex items-center justify-center">
                  <div className="absolute w-8 h-8 bg-indigo-500/30 rounded-full animate-ping" />
                  <div className="relative w-5 h-5 bg-indigo-600 rounded-full border-2 border-white shadow-xl" />
                </div>
              </AdvancedMarker>
            )}
            
            {markers.map(marker => (
              <AdvancedMarker 
                key={marker.id} 
                position={marker.position} 
                title={marker.title}
                onClick={() => setSelectedMarker(marker)}
              >
                <div className="relative group cursor-pointer">
                  <div className="w-9 h-9 bg-rose-500 rounded-full flex items-center justify-center border-2 border-white shadow-2xl transform transition-all duration-300 group-hover:scale-125 group-hover:-translate-y-1">
                    <div className="w-2.5 h-2.5 bg-white rounded-full shadow-inner" />
                  </div>
                  <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-t-[10px] border-t-rose-500 drop-shadow-md" />
                </div>
              </AdvancedMarker>
            ))}

            {selectedMarker && (
              <InfoWindow 
                position={selectedMarker.position} 
                onCloseClick={() => {
                  setSelectedMarker(null);
                  setReviewSummary(null);
                }}
              >
                <div className={`p-0 min-w-[220px] max-w-[280px] overflow-hidden rounded-2xl transition-colors duration-300 ${isDarkMode ? 'bg-slate-900 text-slate-100' : 'bg-white text-slate-900'}`}>
                  {selectedMarker.photoUrl && (
                    <div className="w-full h-36 overflow-hidden p-2">
                      <img 
                        src={selectedMarker.photoUrl} 
                        alt={selectedMarker.title}
                        className="w-full h-full object-cover rounded-2xl shadow-md"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  )}
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className={`font-bold leading-tight transition-colors ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>{selectedMarker.title}</h3>
                      <button 
                        onClick={() => toggleFavorite(selectedMarker)}
                        className={`p-2 rounded-full transition-colors ${favorites.some(f => f.id === selectedMarker.id) ? 'text-rose-500 bg-rose-500/10' : isDarkMode ? 'text-slate-500 hover:bg-slate-800' : 'text-slate-400 hover:bg-slate-100'}`}
                      >
                        <Heart size={18} fill={favorites.some(f => f.id === selectedMarker.id) ? "currentColor" : "none"} />
                      </button>
                    </div>

                    {reviewSummary ? (
                      <div className={`mb-4 p-3 rounded-xl border transition-colors ${isDarkMode ? 'bg-indigo-900/20 border-indigo-900/30' : 'bg-indigo-50 border-indigo-100'}`}>
                        <p className={`text-[10px] font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5 ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'}`}>
                          <Star size={12} fill="currentColor" /> AI Özet: Ne Beğeniliyor?
                        </p>
                        <div className={`text-[11px] leading-relaxed prose prose-xs ${isDarkMode ? 'prose-invert text-slate-300' : 'text-slate-700'}`}>
                          <Markdown>{reviewSummary}</Markdown>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleSummarizeReviews(selectedMarker.id, selectedMarker.title)}
                        disabled={isSummarizing}
                        className={`w-full mb-3 py-2 px-3 border rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-50 ${
                          isDarkMode 
                            ? 'bg-slate-800 border-slate-700 text-indigo-400 hover:bg-slate-700' 
                            : 'bg-white border-indigo-100 text-indigo-600 hover:bg-indigo-50 shadow-sm'
                        }`}
                      >
                        {isSummarizing ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Star size={14} />
                        )}
                        Burada ne beğeniliyor?
                      </button>
                    )}

                    <button
                      onClick={() => handleDrawRoute(selectedMarker.position)}
                      className="w-full py-2.5 px-4 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20 active:scale-[0.98]"
                    >
                      <Navigation size={16} />
                      Yol Tarifi Al
                    </button>
                  </div>
                </div>
              </InfoWindow>
            )}
        </Map>
      </div>

      {routeInfo && (
        <div className={`absolute bottom-24 left-1/2 -translate-x-1/2 z-20 backdrop-blur-md px-6 py-3 rounded-2xl shadow-2xl border flex items-center gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500 transition-colors ${
          isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white/90 border-slate-200'
        }`}>
          <div className="flex flex-col">
            <span className={`text-xs uppercase tracking-wider font-bold ${isDarkMode ? 'text-slate-500' : 'text-slate-500'}`}>Mesafe</span>
            <span className={`text-lg font-black ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>{routeInfo.distance}</span>
          </div>
          <div className={`w-px h-8 ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
          <div className="flex flex-col">
            <span className={`text-xs uppercase tracking-wider font-bold ${isDarkMode ? 'text-slate-500' : 'text-slate-500'}`}>Süre</span>
            <span className={`text-lg font-black ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>{routeInfo.duration}</span>
          </div>
          <button 
            onClick={() => {
              if (directionsRendererRef.current) {
                directionsRendererRef.current.setMap(null);
                directionsRendererRef.current = null;
              }
              setRouteInfo(null);
            }}
            className={`ml-2 p-2 rounded-full transition-colors ${isDarkMode ? 'hover:bg-slate-800 text-slate-500 hover:text-slate-300' : 'hover:bg-slate-100 text-slate-400 hover:text-slate-600'}`}
          >
            <X size={20} />
          </button>
        </div>
      )}

        {/* UI Overlays */}
        <div className="absolute top-4 left-4 z-10 flex flex-col gap-3">
          <div className={`backdrop-blur-md p-3 rounded-2xl shadow-lg border flex items-center gap-3 transition-colors ${
            isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white/90 border-slate-200'
          }`}>
            <div className="p-2 bg-indigo-600 rounded-xl text-white shadow-lg shadow-indigo-500/20">
              <MapPin size={20} />
            </div>
            <div>
              <h1 className={`text-sm font-bold transition-colors ${isDarkMode ? 'text-slate-100' : 'text-slate-800'}`}>GeoChat AI</h1>
              <p className={`text-[10px] font-medium uppercase tracking-wider transition-colors ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>Maps Grounded Assistant</p>
            </div>
          </div>

          <button 
            id="recenter-map-btn"
            onClick={() => {
              if (userLocation && map) {
                map.panTo(userLocation);
                map.setZoom(15);
              }
            }}
            className={`backdrop-blur-md p-3 rounded-xl shadow-md border transition-all flex items-center gap-2 text-xs font-bold ${
              isDarkMode 
                ? 'bg-slate-900/90 border-slate-800 text-slate-400 hover:text-indigo-400' 
                : 'bg-white/90 border-slate-200 text-slate-600 hover:text-indigo-600'
            }`}
          >
            <Navigation size={14} />
            Haritayı Ortala
          </button>
        </div>

        {/* Chat Sidebar */}
        <div className={`absolute top-0 right-0 h-full z-20 transition-all duration-500 ease-in-out ${isChatOpen ? 'w-[400px]' : 'w-0'}`}>
          <ChatInterface 
            messages={messages} 
            onSendMessage={handleSendMessage} 
            isLoading={isLoading}
            currentLocation={userLocation}
            favorites={favorites}
            onFavoriteClick={(fav) => {
              if (map) {
                map.panTo(fav.position);
                map.setZoom(16);
              }
              setSelectedMarker(fav);
            }}
            onToggleFavorite={toggleFavorite}
            isDarkMode={isDarkMode}
          />
          
          <button 
            onClick={() => setIsChatOpen(!isChatOpen)}
            className={`absolute top-1/2 -left-4 -translate-y-1/2 w-8 h-12 border shadow-lg rounded-l-xl flex items-center justify-center transition-colors z-30 ${
              isDarkMode 
                ? 'bg-slate-900 border-slate-800 text-slate-500 hover:text-indigo-400' 
                : 'bg-white border-slate-200 text-slate-400 hover:text-indigo-600'
            }`}
          >
            {isChatOpen ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
          </button>
        </div>

        {!isChatOpen && (
          <motion.button
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            onClick={() => setIsChatOpen(true)}
            className="absolute bottom-6 right-6 p-4 bg-indigo-600 text-white rounded-full shadow-2xl hover:bg-indigo-700 transition-all z-10"
          >
            <MessageSquare size={24} />
          </motion.button>
        )}
      </div>
    );
  }
