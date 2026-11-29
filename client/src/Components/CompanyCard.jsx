function websiteHref(website) {
  if (!website) return ''
  return /^https?:\/\//i.test(website) ? website : `https://${website}`
}

function logoSrc(path) {
  if (/^https?:\/\//i.test(path)) return path
  return `http://localhost:5000/${path.replace(/^\/+/, '')}`
}

function CompanyCard({ profile, companyName }) {
  const name = profile?.company_name || companyName || 'Company'
  const website = profile?.company_website

  return (
    <section className="card company-card" aria-label="Company information">
      {profile?.logo_path ? (
        <img className="company-logo" src={logoSrc(profile.logo_path)} alt={`${name} logo`} />
      ) : (
        <div className="company-logo company-logo-placeholder" aria-hidden="true">
          {name.slice(0, 1).toUpperCase()}
        </div>
      )}
      <div className="company-card-content">
        <h3>{name}</h3>
        {profile?.job_title && <p className="muted">{profile.job_title}</p>}
        {profile?.company_size && <p className="muted">{profile.company_size}</p>}
        {profile?.company_description && <p className="prose">{profile.company_description}</p>}
        {website && (
          <a href={websiteHref(website)} target="_blank" rel="noreferrer">
            Visit company website
          </a>
        )}
      </div>
    </section>
  )
}

export default CompanyCard
