import React, { useContext, useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { StoreContext } from '../../Context/StoreContext';
import './MyProfile.css';

const MyProfile = () => {
  const { token, url, selectedLocationKey, allSavedLocations } = useContext(StoreContext);
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      if (!token) {
        navigate('/');
        return;
      }
      try {
        setLoading(true);
        const response = await axios.get(url + '/api/user/profile', { headers: { token } });
        if (response?.data?.success) {
          setProfile(response.data.user || null);
          return;
        }
        setProfile(null);
      } catch (error) {
        console.error('Profile load failed:', error?.message);
        setProfile(null);
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [token, url, navigate]);

  const selectedAddress = allSavedLocations.find((item) => item.key === selectedLocationKey);

  if (loading) {
    return <section className='my-profile'><p className='profile-loading'>Loading profile...</p></section>;
  }

  return (
    <section className='my-profile'>
      <div className='my-profile-card'>
        <h1>My Profile</h1>
        <div className='profile-grid'>
          <div>
            <label>Full Name</label>
            <p>{profile?.fullName || '-'}</p>
          </div>
          <div>
            <label>Email</label>
            <p>{profile?.email || '-'}</p>
          </div>
          <div>
            <label>Phone</label>
            <p>{profile?.phone || '-'}</p>
          </div>
          <div>
            <label>Role</label>
            <p>{profile?.role || 'user'}</p>
          </div>
        </div>

        <div className='profile-address-block'>
          <h3>Current Delivery Address</h3>
          <p>{selectedAddress?.fullAddress || 'No address selected'}</p>
          <small>
            {[selectedAddress?.landmark, selectedAddress?.city || selectedAddress?.district, selectedAddress?.state, selectedAddress?.pincode]
              .filter(Boolean)
              .join(', ') || 'Add your address from location picker in navbar.'}
          </small>
        </div>

        <div className='profile-address-block'>
          <h3>Saved Addresses</h3>
          {(Array.isArray(profile?.addresses) && profile.addresses.length) ? (
            <div className='saved-addresses-list'>
              {profile.addresses.map((address) => (
                <div key={address.addressId} className='saved-address-item'>
                  <strong>{address.addressType || address.type || 'Home'}</strong>
                  <p>{address.fullAddress || [address.houseNo, address.street].filter(Boolean).join(', ') || '-'}</p>
                  <small>
                    {[address.landmark, address.city, address.state, address.country, address.pincode]
                      .filter(Boolean)
                      .join(', ')}
                  </small>
                </div>
              ))}
            </div>
          ) : <p className='no-address-text'>No addresses available.</p>}
        </div>
      </div>
    </section>
  );
};

export default MyProfile;
