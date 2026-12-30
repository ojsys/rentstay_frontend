import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { propertyAPI, messagingAPI, visitAPI } from '../services/api';
import { MapPin, Bed, Bath, Home, Shield, Car, Plug, Droplets, Sofa, CheckCircle, Loader2, MessageSquare, Clock, ArrowLeft } from 'lucide-react';
import { applicationAPI } from '../services/api';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';
import { getErrorMessage } from '../utils/errors';
import { usePageTitle } from '../hooks/usePageTitle';
import ShareButton from '../components/common/ShareButton';
import { propertyShareUrl } from '../utils/links';
import { ShareLinks, FloatingShare } from '../components/common/SocialShare';

const DetailRow = ({ label, value }) => (
  <div className="flex justify-between py-2 border-b last:border-b-0">
    <span className="text-dark-600">{label}</span>
    <span className="font-medium text-dark-900">{value}</span>
  </div>
);

const Amenity = ({ icon: Icon, label, enabled }) => (
  <div className={`flex items-center space-x-2 ${enabled ? 'text-dark-800' : 'text-dark-400'}`}>
    <Icon size={18} className={enabled ? 'text-primary' : ''} />
    <span className="text-sm">{label}</span>
  </div>
);

const PropertyDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [property, setProperty] = useState(null);
  usePageTitle(property?.page_title);
  // The floating share bar steps aside while the inline row is on screen.
  const [inlineShareVisible, setInlineShareVisible] = useState(false);
  const [pendingApproval, setPendingApproval] = useState(false);
  const [error, setError] = useState(null);
  const [starting, setStarting] = useState(false);
  const [similar, setSimilar] = useState([]);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const load = async () => {
    try {
      setLoading(true);
      const res = await propertyAPI.get(id);
      setProperty(res.data);
    } catch (e) {
      if (e?.response?.status === 403 && e?.response?.data?.pending_approval) {
        setPendingApproval(true);
      } else {
        setError('Failed to load property');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    const loadSimilar = async () => {
      if (!property) return;
      try {
        const params = {
          status: 'available',
          property_type: property.property_type,
        };
        if (property.lga?.id) params.lga = property.lga.id;
        else if (property.state?.id) params.state = property.state.id;

        const res = await propertyAPI.getAll(params);
        const items = (res.data.results || res.data || []).filter(p => p.id !== property.id).slice(0, 6);
        setSimilar(items);
      } catch (_) {
        setSimilar([]);
      }
    };
    loadSimilar();
  }, [property]);

  const images = useMemo(() => {
    const imgs = property?.images || [];
    if (imgs.length === 0) return ['/placeholder-property.jpg'];
    return imgs.map(i => i.image);
  }, [property]);

  const messageLandlord = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setStarting(true);
    try {
      const res = await messagingAPI.startConversation(property.id);
      const convoId = res.data?.id;
      if (convoId) {
        navigate(`/messages?conversation=${convoId}`);
      } else {
        navigate('/messages');
      }
    } catch (e) {
      navigate('/messages');
    } finally {
      setStarting(false);
    }
  };

  const [visitOpen, setVisitOpen] = useState(false);
  const [visitDateTime, setVisitDateTime] = useState('');
  const [visitNote, setVisitNote] = useState('');
  const [visitLoading, setVisitLoading] = useState(false);

  const openVisit = () => {
    if (!isAuthenticated) { navigate('/login'); return; }
    setVisitOpen(true);
  };

  const submitVisit = async (e) => {
    e.preventDefault();
    if (!visitDateTime) { toast.error('Please choose date and time'); return; }
    setVisitLoading(true);
    try {
      await visitAPI.create(property.id, new Date(visitDateTime).toISOString(), visitNote);
      toast.success('Visit requested! The landlord will confirm.');
      setVisitOpen(false);
      setVisitNote('');
      setVisitDateTime('');
    } catch (e) {
      toast.error(getErrorMessage(e, 'Failed to request visit'));
    } finally {
      setVisitLoading(false);
    }
  };

  const [applyOpen, setApplyOpen] = useState(false);
  const [applyMessage, setApplyMessage] = useState('');
  const [applyLoading, setApplyLoading] = useState(false);

  const submitApplication = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      setApplyLoading(true);
      await applicationAPI.apply(property.id, applyMessage);
      toast.success('Application submitted');
      setApplyOpen(false);
      setApplyMessage('');
    } catch (e) {
      toast.error(getErrorMessage(e, 'Failed to apply'));
    } finally {
      setApplyLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-dark-500">
        <Loader2 className="animate-spin mr-2" /> Loading property...
      </div>
    );
  }

  if (pendingApproval) {
    const dashboardPath = user?.user_type === 'agent'
      ? '/agent/dashboard/properties'
      : user?.user_type === 'landlord'
        ? '/dashboard/home'
        : '/dashboard';

    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="max-w-lg w-full">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-100 mb-4">
              <Clock className="text-amber-500" size={32} />
            </div>
            <h1 className="text-2xl font-display font-bold text-dark-900 mb-2">Pending Approval</h1>
            <p className="text-dark-500">
              This property is currently under review and is not yet publicly visible.
              Once approved by our team, it will appear in search results and be open for applications.
            </p>
          </div>

          {/* Steps / info */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 text-sm text-amber-800 space-y-2">
            <p className="font-semibold text-amber-900">What happens next?</p>
            <ul className="space-y-1 list-disc list-inside text-amber-700">
              <li>Our team reviews new listings within 24–48 hours</li>
              <li>You'll receive an email notification once it's approved</li>
              <li>If there's an issue, we'll reach out with details</li>
            </ul>
          </div>

          <div className="flex flex-col sm:flex-row justify-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="btn btn-secondary inline-flex items-center justify-center gap-2"
            >
              <ArrowLeft size={16} /> Go Back
            </button>
            {isAuthenticated && (
              <button
                onClick={() => navigate(dashboardPath)}
                className="btn btn-primary inline-flex items-center justify-center gap-2"
              >
                Back to Dashboard
              </button>
            )}
            <a
              href="mailto:support@myrentstay.com?subject=Property%20Approval%20Request"
              className="btn btn-secondary inline-flex items-center justify-center gap-2 text-dark-700"
            >
              Contact Support
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-dark-500 mb-4">We couldn't load this property. It may have been removed or the link is incorrect.</p>
          <div className="flex justify-center gap-3">
            <button onClick={() => navigate(-1)} className="btn btn-secondary inline-flex items-center gap-2">
              <ArrowLeft size={16} /> Go Back
            </button>
            <button onClick={() => navigate('/properties')} className="btn btn-primary">
              Browse Properties
            </button>
          </div>
        </div>
      </div>
    );
  }

  const locationText = [
    property.address,
    property.lga?.name,
    property.state?.name,
  ].filter(Boolean).join(', ');

  const isOwnerOrAgent = user && (
    user.id === property.landlord?.id || user.id === property.agent?.id
  );
  const PUBLICLY_VISIBLE = ['available', 'rented', 'maintenance'];
  const isNotLive = !PUBLICLY_VISIBLE.includes(property.status);
  // Only live properties have a share preview; a draft link would 404.
  const shareUrl = isNotLive ? null : propertyShareUrl(property);
  const shareText = [property.title, [property.lga?.name, property.state?.name].filter(Boolean).join(', ')]
    .filter(Boolean).join(' — ');

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container-custom space-y-8">

        {/* Approval banner — shown to owner/agent when property isn't live */}
        {isOwnerOrAgent && isNotLive && (
          <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm">
            <Clock size={18} className="mt-0.5 flex-shrink-0 text-amber-500" />
            <div>
              <p className="font-semibold">This property is not publicly visible yet</p>
              <p className="text-amber-700 mt-0.5">
                Status: <span className="capitalize font-medium">{property.status}</span>.
                Only you and your assigned agent can view this page. It will become visible to tenants once approved.
              </p>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="min-w-0">
            <h1 className="text-3xl md:text-4xl font-display font-bold text-dark-900 mb-2">{property.title}</h1>
            <div className="flex items-center text-dark-600">
              <MapPin size={18} className="text-primary mr-2" /> {locationText}
            </div>
          </div>
          {/* Shares the backend preview URL, not this page's — crawlers do not
              run JavaScript, so a link to the app previews as a bare URL. */}
          <ShareButton
            url={propertyShareUrl(property)}
            title={property.title}
            className="flex-shrink-0 mt-1"
          />
        </div>

        {/* Gallery + Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="grid grid-cols-4 gap-2">
              <div className="col-span-4 h-80 md:h-[420px] bg-gray-100 rounded-xl overflow-hidden cursor-pointer" onClick={() => { setLightboxIndex(0); setLightboxOpen(true); }}>
                <img src={images[0]} alt={property.title} className="w-full h-full object-cover" />
              </div>
              {images.slice(1, 5).map((src, i) => (
                <div key={i} className="h-28 bg-gray-100 rounded-lg overflow-hidden cursor-pointer" onClick={() => { setLightboxIndex(i + 1); setLightboxOpen(true); }}>
                  <img src={src} alt={`Image ${i + 2}`} className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="card">
              <div>
                <p className="text-sm text-dark-600">Rent ({property.rent_term === 'monthly' ? 'monthly' : property.rent_term === 'biannual' ? 'biannual' : 'yearly'})</p>
                <p className="text-3xl font-bold text-primary">₦{Number(property.rent_amount).toLocaleString()}</p>
              </div>
              <div className="border-t mt-3 pt-3 space-y-1.5 text-sm">
                <div className="flex justify-between text-dark-600">
                  <span>Base Rent</span>
                  <span className="font-medium text-dark-800">₦{Number(property.rent_amount).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-dark-600">
                  <span>Caution Fee (10%)</span>
                  <span className="font-medium text-accent">₦{Number(property.caution_fee).toLocaleString()}</span>
                </div>
                {property.has_agent_fee && (
                  <div className="flex justify-between text-amber-700">
                    <span>Agent Affiliate Fee ({property.agent_fee_percent}%)</span>
                    <span className="font-medium">₦{Number(property.agent_fee_amount).toLocaleString()}</span>
                  </div>
                )}
                {property.has_legal_fee && (
                  <div className="flex justify-between text-blue-700">
                    <span>Legal Service Fee ({property.legal_fee_percent}%)</span>
                    <span className="font-medium">₦{Number(property.legal_fee_amount).toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-dark-900 border-t pt-1.5">
                  <span>Total to Move In</span>
                  <span className="text-primary">₦{Number(property.total_amount).toLocaleString()}</span>
                </div>
                {(property.has_agent_fee || property.has_legal_fee) && (
                  <p className="text-xs text-dark-400 pt-1">* Fees set by the landlord are included in your move-in total.</p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 mt-6 text-sm">
                <DetailRow label="Type" value={property.property_type} />
                <DetailRow label="Bedrooms" value={property.bedrooms} />
                <DetailRow label="Bathrooms" value={property.bathrooms} />
                {property.toilets ? <DetailRow label="Toilets" value={property.toilets} /> : null}
                {property.square_feet ? <DetailRow label="Sq Ft" value={property.square_feet} /> : null}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
                <button onClick={messageLandlord} className="btn btn-primary w-full inline-flex items-center justify-center" disabled={starting}>
                  <MessageSquare size={18} className="mr-2" /> {starting ? 'Opening...' : 'Message Landlord'}
                </button>
                <button onClick={openVisit} className="btn btn-secondary w-full inline-flex items-center justify-center">
                  <MessageSquare size={18} className="mr-2" /> Schedule Visit
                </button>
                <button onClick={() => setApplyOpen(true)} className="btn btn-accent w-full inline-flex items-center justify-center">
                  Apply to Rent
                </button>
              </div>
            </div>
            {/* Landlord Card */}
            {property.landlord && (
              <div className="card mt-4">
                <h3 className="text-lg font-semibold text-dark-900 mb-2">Listed By</h3>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-primary-100 text-primary flex items-center justify-center font-semibold">
                    {(property.landlord.first_name || 'L').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium text-dark-900">{property.landlord.full_name || property.landlord.first_name || 'Landlord'}</p>
                  </div>
                </div>
              </div>
            )}
        </div>
      </div>

      {visitOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" role="dialog" aria-modal="true">
          <div className="bg-white rounded-xl shadow-xl w-[92vw] max-w-md p-5">
            <h3 className="text-lg font-semibold text-dark-900 mb-3">Schedule a Visit</h3>
            <form onSubmit={submitVisit} className="space-y-3">
              <div>
                <label className="label">Preferred Date & Time</label>
                <input type="datetime-local" className="input w-full" value={visitDateTime} onChange={(e) => setVisitDateTime(e.target.value)} required />
              </div>
              <div>
                <label className="label">Note (optional)</label>
                <textarea className="input w-full min-h-[90px]" value={visitNote} onChange={(e) => setVisitNote(e.target.value)} placeholder="Any notes for the landlord (e.g. your availability)" />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button type="button" className="btn" onClick={() => setVisitOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={visitLoading}>{visitLoading ? 'Sending...' : 'Request Visit'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 card">
            <h2 className="text-xl font-semibold text-dark-900 mb-4">Description</h2>
            <div
              className="text-dark-700 leading-relaxed prose prose-sm max-w-none
                [&>p]:mb-3 [&>ul]:list-disc [&>ul]:ml-4 [&>ol]:list-decimal [&>ol]:ml-4
                [&>li]:mb-1 [&>a]:text-primary [&>a]:underline"
              dangerouslySetInnerHTML={{ __html: property.description }}
            />
            {shareUrl && (
              <ShareLinks
                url={shareUrl}
                text={shareText}
                heading="Share this property"
                className="mt-6 pt-5 border-t border-gray-100"
                onVisibleChange={setInlineShareVisible}
              />
            )}
          </div>

          <div className="card">
            <h2 className="text-xl font-semibold text-dark-900 mb-4">Amenities</h2>
            <div className="grid grid-cols-2 gap-3">
              <Amenity icon={Car} label="Parking" enabled={property.has_parking} />
              <Amenity icon={Sofa} label="Furnished" enabled={property.is_furnished} />
              <Amenity icon={Droplets} label="Water" enabled={property.has_water} />
              <Amenity icon={Plug} label="Electricity" enabled={property.has_electricity} />
              <Amenity icon={Shield} label="Security" enabled={property.has_security} />
              <Amenity icon={Home} label="Compound" enabled={property.has_compound} />
              <Amenity icon={Home} label="Kitchen" enabled={property.has_kitchen} />
            </div>
          </div>
        </div>

        {/* Similar Properties */}
        <div>
          <h2 className="text-2xl font-display font-bold text-dark-900 mb-4">Similar Properties</h2>
          {similar.length === 0 ? (
            <p className="text-dark-600">No similar properties found.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {similar.map((p) => (
                <div key={p.id} className="card">
                  <div className="h-40 w-full rounded-lg overflow-hidden mb-3">
                    <img src={p.primary_image || '/placeholder-property.jpg'} alt={p.title} className="w-full h-full object-cover" />
                  </div>
                  <h3 className="font-semibold text-dark-900 mb-1">{p.title}</h3>
                  <p className="text-sm text-dark-600 mb-2">{[p.area, p.lga_name, p.state_name].filter(Boolean).join(', ')}</p>
                  <div className="flex items-center justify-between">
                    <p className="text-primary font-semibold">₦{Number(p.rent_amount).toLocaleString()}</p>
                    <button onClick={() => navigate(`/properties/${p.id}`)} className="btn btn-secondary btn-sm">View</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {shareUrl && <FloatingShare url={shareUrl} text={shareText} hidden={inlineShareVisible} />}

        {/* Lightbox */}
        {lightboxOpen && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
            <button className="absolute top-6 right-6 text-white text-2xl" onClick={() => setLightboxOpen(false)}>×</button>
            <button className="absolute left-6 text-white text-3xl" onClick={() => setLightboxIndex((lightboxIndex - 1 + images.length) % images.length)}>&lsaquo;</button>
            <img src={images[lightboxIndex]} alt="Preview" className="max-h-[80vh] max-w-[90vw] object-contain" />
            <button className="absolute right-6 text-white text-3xl" onClick={() => setLightboxIndex((lightboxIndex + 1) % images.length)}>&rsaquo;</button>
          </div>
        )}

        {/* Apply Modal */}
        {applyOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 w-full max-w-lg shadow-xl">
              <h3 className="text-xl font-semibold text-dark-900 mb-4">Apply to Rent</h3>
              <form onSubmit={submitApplication} className="space-y-3">
                <div>
                  <label className="label">Message (optional)</label>
                  <textarea value={applyMessage} onChange={(e) => setApplyMessage(e.target.value)} className="input min-h-[120px]" placeholder="Tell the landlord about yourself, preferred move-in date, etc." />
                </div>
                <div className="flex justify-end gap-3">
                  <button type="button" onClick={() => setApplyOpen(false)} className="btn">Cancel</button>
                  <button type="submit" disabled={applyLoading} className="btn btn-primary">{applyLoading ? 'Submitting...' : 'Submit Application'}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PropertyDetail;
