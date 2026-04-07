import { useAuth } from '../context/AuthContext'

function Profile() {
  const { partner } = useAuth()
  const address = partner?.address || {}

  return (
    <section className="page">
      <h3>Profile</h3>
      <div className="profile-header">
        {partner?.profileImage ? (
          <img className="profile-avatar" src={partner.profileImage} alt={partner?.name || 'Partner'} />
        ) : null}
        <div>
          <p><strong>Name:</strong> {partner?.name || '-'}</p>
          <p><strong>Email:</strong> {partner?.email || '-'}</p>
          <p><strong>Phone:</strong> {partner?.phone || '-'}</p>
        </div>
      </div>
      <div className="form-card">
        <p><strong>Vehicle:</strong> {partner?.vehicleType || '-'} {partner?.vehicleNumber ? `(${partner.vehicleNumber})` : ''}</p>
        <p><strong>Aadhaar:</strong> {partner?.aadhaarNumber || '-'}</p>
        <p><strong>License:</strong> {partner?.licenseNumber || '-'}</p>
        <p><strong>Verification:</strong> {partner?.isVerified ? 'Verified' : 'Pending Verification'}</p>
        <p><strong>Status:</strong> {partner?.isOnline ? 'Online' : 'Offline'} / {partner?.isAvailable ? 'Available' : 'Busy'}</p>
        <p><strong>Average Rating:</strong> {Number(partner?.rating || 0).toFixed(1)} ({partner?.ratingCount || 0})</p>
      </div>

      <div className="form-card">
        <h4>Address</h4>
        <p><strong>Type:</strong> {address?.addressType || address?.type || '-'}</p>
        <p><strong>House No:</strong> {address?.houseNo || '-'}</p>
        <p><strong>Street:</strong> {address?.street || '-'}</p>
        <p><strong>Landmark:</strong> {address?.landmark || '-'}</p>
        <p><strong>City:</strong> {address?.city || '-'}</p>
        <p><strong>State:</strong> {address?.state || '-'}</p>
        <p><strong>Country:</strong> {address?.country || '-'}</p>
        <p><strong>Pincode:</strong> {address?.pincode || '-'}</p>
      </div>

      <div className="form-card">
        <h4>Documents</h4>
        {partner?.licenseImage ? (
          <img className="profile-doc" src={partner.licenseImage} alt="License" />
        ) : (
          <p className="muted">No license image uploaded.</p>
        )}
      </div>
    </section>
  )
}

export default Profile
