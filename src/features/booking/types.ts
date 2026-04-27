export type TallerSlug = 'tlm-carabanchel' | 'm3-car-center' | 'tlm-arroyomolinos' | 'collado-villalba'

export type TallerName = 'TLM Carabanchel' | 'M3 Car Center' | 'TLM Arroyomolinos' | 'Grand Prix'

export type CapacityRule = 'fixed' | 'carabanchel_alternating'

export type TallerConfig = {
  slug: TallerSlug
  name: TallerName
  availabilityName: string
  primaryColor: string
  address: string
  mapsUrl: string
  capacityRule: CapacityRule
  maxConcurrent: number
}

export type AvailableSlot = {
  hour: number
  label: string
  available: boolean
}

export type PublicAppointmentInput = {
  taller: TallerSlug
  service_id: string
  scheduled_at: string
  customer_name: string
  customer_phone: string
  customer_vehicle: string
  remove_old_tint?: boolean
}

export const TALLER_CONFIGS: Record<TallerSlug, TallerConfig> = {
  'tlm-carabanchel': {
    slug: 'tlm-carabanchel',
    name: 'TLM Carabanchel',
    availabilityName: 'TLM Carabanchel',
    primaryColor: '#EA7100',
    address: 'C/ Conde de Vistahermosa, 48, Carabanchel, Madrid',
    mapsUrl: 'https://maps.google.com/?q=Calle+del+Conde+de+Vistahermosa,+48,+Carabanchel,+Madrid',
    capacityRule: 'carabanchel_alternating',
    maxConcurrent: 2,
  },
  'm3-car-center': {
    slug: 'm3-car-center',
    name: 'M3 Car Center',
    availabilityName: 'M3 Car Center',
    primaryColor: '#D21B07',
    address: 'C/ de Móstoles, 93, Fuenlabrada, Madrid',
    mapsUrl: 'https://maps.google.com/?q=Calle+de+Mostoles,+93,+Fuenlabrada,+Madrid',
    capacityRule: 'fixed',
    maxConcurrent: 3,
  },
  'tlm-arroyomolinos': {
    slug: 'tlm-arroyomolinos',
    name: 'TLM Arroyomolinos',
    availabilityName: 'TLM Arroyomolinos',
    primaryColor: '#EA7100',
    address: 'C. Fresadores, 18, Arroyomolinos, Madrid',
    mapsUrl: 'https://maps.google.com/?q=Calle+Fresadores,+18,+Arroyomolinos,+Madrid',
    capacityRule: 'fixed',
    maxConcurrent: 1,
  },
  'collado-villalba': {
    slug: 'collado-villalba',
    name: 'Grand Prix',
    availabilityName: 'Collado Villalba',
    primaryColor: '#D21B07',
    address: 'C. Inglaterra, 6-8, Collado Villalba, Madrid',
    mapsUrl: 'https://maps.google.com/?q=Calle+Inglaterra,+6,+Collado+Villalba,+Madrid',
    capacityRule: 'fixed',
    maxConcurrent: 1,
  },
}
