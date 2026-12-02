import type { Lang } from '../shared/types';

export const UI_COPY: Record<
  Lang,
  {
    seoTitle: string;
    seoDescription: string;
    nav: {
      home: string;
      transfers: string;
      airports: string;
      hotels: string;
      destinations: string;
      tours: string;
      rates: string;
      book: string;
      about: string;
      contact: string;
      admin: string;
    };
    hero: {
      badge: string;
      ctaBook: string;
      ctaQuote: string;
      ctaFind: string;
      fleetTag: string;
      fleetSpec: string;
      trustLine: string;
    };
    sections: {
      servicesTitle: string;
      servicesSubtitle: string;
      advantagesTitle: string;
      advantagesSubtitle: string;
      fleetTitle: string;
      fleetSubtitle: string;
      quoteTitle: string;
      quoteSubtitle: string;
      airportsTitle: string;
      airportsSubtitle: string;
      portsTitle: string;
      portsSubtitle: string;
      hotelsTitle: string;
      hotelsSubtitle: string;
      destinationsTitle: string;
      destinationsSubtitle: string;
      toursTitle: string;
      toursSubtitle: string;
      ratesTitle: string;
      ratesSubtitle: string;
      aboutTitle: string;
      faqTitle: string;
      termsTitle: string;
      contactTitle: string;
      contactSubtitle: string;
      paymentTitle: string;
      paymentSubtitle: string;
    };
    advantages: string[];
    quote: {
      tabNew: string;
      tabLookup: string;
      serviceType: string;
      tripMode: string;
      oneWay: string;
      roundTrip: string;
      hourly: string;
      tourMode: string;
      hoursCount: string;
      selectTour: string;
      origin: string;
      destination: string;
      customAddressBtn: string;
      listSelectBtn: string;
      customAddressPlaceholder: string;
      searchLocationPlaceholder: string;
      date: string;
      time: string;
      passengers: string;
      luggage: string;
      flightNumber: string;
      promoCode: string;
      applyPromo: string;
      clientName: string;
      clientCountry: string;
      clientEmail: string;
      clientPhone: string;
      notes: string;
      paymentMethod: string;
      paymentMode: string;
      payFull: string;
      payDeposit: string;
      payArrival: string;
      estimatedTotal: string;
      depositDue: string;
      balanceDue: string;
      requestQuoteLabel: string;
      requestQuoteNote: string;
      submitBooking: string;
      submitting: string;
      bookingConfirmedTitle: string;
      bookingCodeLabel: string;
      downloadVoucher: string;
      sendWhatsappNotice: string;
      newBookingBtn: string;
      lookupPlaceholder: string;
      lookupBtn: string;
      requestModBtn: string;
      requestCancelBtn: string;
      modPlaceholder: string;
      sendRequestBtn: string;
      statusLabels: Record<string, string>;
    };
    directories: {
      searchHotels: string;
      allProvinces: string;
      allCities: string;
      allRegions: string;
      showingHotels: string;
      setAsOrigin: string;
      setAsDestination: string;
      quoteTransfer: string;
      quoteFromHere: string;
      quoteToHere: string;
      bookTour: string;
      viewItinerary: string;
      hideItinerary: string;
      hoursUnit: string;
      fromPrice: string;
      extraPax: string;
      showMore: string;
      showLess: string;
      noResults: string;
    };
    rates: {
      routeCol: string;
      pax1_2: string;
      pax3: string;
      pax4: string;
      pax5: string;
      pax6: string;
      roundtripCol: string;
      actionCol: string;
      otherDestinationsTitle: string;
      toursRatesTitle: string;
      promosTitle: string;
      customRouteNote: string;
    };
    contact: {
      name: string;
      email: string;
      phone: string;
      country: string;
      subject: string;
      message: string;
      sendBtn: string;
      sentOk: string;
      mapTitle: string;
      mapHint: string;
      directWhatsapp: string;
      rucLabel: string;
      domainLabel: string;
    };
    footer: {
      rights: string;
      ownerPanel: string;
      whatsappFloat: string;
    };
  }
> = {
  es: {
    seoTitle: 'H.G. Travel & Tours Panamá | Traslados Privados VIP y Tours Exclusivos',
    seoDescription:
      'Servicio Premium VIP de transporte privado en Panamá, traslados aeropuerto Tocumen, hoteles, Colón 2000, Coronado y tours privados en GAC GS8 2026 4WD.',
    nav: {
      home: 'Inicio',
      transfers: 'Traslados privados',
      airports: 'Aeropuertos',
      hotels: 'Hoteles',
      destinations: 'Destinos turísticos',
      tours: 'Tours privados',
      rates: 'Tarifas',
      book: 'Reservar',
      about: 'Nosotros',
      contact: 'Contacto',
      admin: 'Panel Propietario',
    },
    hero: {
      badge: 'Servicio Premium VIP · República de Panamá',
      ctaBook: 'Reservar ahora',
      ctaQuote: 'Cotizar mi traslado',
      ctaFind: 'Encuéntranos',
      fleetTag: 'Unidad Insignia 2026',
      fleetSpec: 'GAC GS8 New Speed Silver 2026 4WD · Interior negro · Techo panorámico',
      trustLine: 'Atención ejecutiva 24/7 · RUC 4-705-1452 DV 83 · WhatsApp +507 6893-8639',
    },
    sections: {
      servicesTitle: 'Servicios Ejecutivos y Turísticos',
      servicesSubtitle: 'Soluciones de movilidad privada diseñadas bajo estándares de puntualidad, discreción y confort superior.',
      advantagesTitle: 'Estándar Premium H.G. Travel',
      advantagesSubtitle: 'Cada trayecto incluye amenidades de cortesía y seguimiento continuo de principio a fin.',
      fleetTitle: 'Flota Ejecutiva',
      fleetSubtitle: 'Vehículos modernos climatizados con mantenimiento certificado y capacidad adaptable.',
      quoteTitle: 'Cotizador Automático y Reservas',
      quoteSubtitle: 'Calcule su tarifa oficial al instante o solicite una cotización personalizada y gestione su código de reserva.',
      airportsTitle: 'Aeropuertos y Terminales Portuarias',
      airportsSubtitle: 'Cobertura directa en los principales aeropuertos nacionales e internacionales y puertos de cruceros de Panamá.',
      portsTitle: 'Puertos y Terminales de Cruceros',
      portsSubtitle: 'Coordinación precisa para embarques, desembarques y ejecutivos marítimos.',
      hotelsTitle: 'Directorio Completo de Hoteles en Panamá',
      hotelsSubtitle: 'Más de 150 establecimientos reales organizados por provincia, ciudad y zona. Seleccione cualquier hotel como origen o destino.',
      destinationsTitle: 'Directorio de Destinos Turísticos',
      destinationsSubtitle: 'Explore el Canal de Panamá, Caribe, Pacífico, selva tropical y tierras altas con traslado privado a medida.',
      toursTitle: 'Tours Privados Exclusivos',
      toursSubtitle: 'Experiencias privadas con itinerario optimizado y conductor profesional en vehículo VIP.',
      ratesTitle: 'Tarifario Oficial de Referencia',
      ratesSubtitle: 'Tarifas transparentes por ruta y cantidad de pasajeros. Las rutas no listadas se cotizan de forma personalizada.',
      aboutTitle: 'Sobre H.G. Travel & Tours Panamá',
      faqTitle: 'Preguntas Frecuentes',
      termsTitle: 'Condiciones del Servicio',
      contactTitle: 'Contacto y Mapa de Cobertura',
      contactSubtitle: 'Atención directa con el propietario vía WhatsApp, correo electrónico o formulario de contacto.',
      paymentTitle: 'Métodos de Pago Aceptados',
      paymentSubtitle: 'Opciones flexibles de pago completo, anticipo de reserva o pago al llegar.',
    },
    advantages: [
      'Servicio privado',
      'Atención personalizada',
      'Seguimiento del servicio',
      'Puntualidad garantizada',
      'WiFi a bordo',
      'Agua de cortesía',
      'Vehículos climatizados',
      'Reservas anticipadas',
      'Servicio puerta a puerta',
    ],
    quote: {
      tabNew: 'Nueva Reserva / Cotizar',
      tabLookup: 'Consultar / Modificar Reserva',
      serviceType: 'Tipo de servicio',
      tripMode: 'Modalidad',
      oneWay: 'Solo ida',
      roundTrip: 'Ida y vuelta',
      hourly: 'Por horas',
      tourMode: 'Tour privado',
      hoursCount: 'Horas solicitadas',
      selectTour: 'Seleccionar Tour Privado',
      origin: 'Lugar de recogida (Origen)',
      destination: 'Lugar de destino',
      customAddressBtn: 'Escribir dirección personalizada',
      listSelectBtn: 'Elegir del directorio',
      customAddressPlaceholder: 'Ej. Torre Paitilla, PH Costa del Este o dirección exacta...',
      searchLocationPlaceholder: 'Buscar aeropuerto, puerto, hotel o destino...',
      date: 'Fecha del servicio',
      time: 'Hora de recogida',
      passengers: 'Número de pasajeros',
      luggage: 'Cantidad de maletas',
      flightNumber: 'Número de vuelo (opcional)',
      promoCode: 'Código promocional',
      applyPromo: 'Aplicar',
      clientName: 'Nombre completo del cliente',
      clientCountry: 'País de residencia',
      clientEmail: 'Correo electrónico',
      clientPhone: 'Teléfono / WhatsApp',
      notes: 'Observaciones o requerimientos especiales',
      paymentMethod: 'Método de pago preferido',
      paymentMode: 'Modalidad de pago',
      payFull: 'Pago completo',
      payDeposit: 'Anticipo de reserva',
      payArrival: 'Pagar al abordar / Efectivo',
      estimatedTotal: 'Tarifa calculada',
      depositDue: 'Anticipo requerido',
      balanceDue: 'Saldo pendiente',
      requestQuoteLabel: 'Solicitar cotización',
      requestQuoteNote: 'No existe una tarifa fija automática para esta ruta. Envíe su solicitud y recibirá respuesta inmediata.',
      submitBooking: 'Confirmar y Enviar Reserva',
      submitting: 'Registrando reserva...',
      bookingConfirmedTitle: 'Reserva Registrada en Base de Datos',
      bookingCodeLabel: 'Código Único de Reserva',
      downloadVoucher: 'Descargar Comprobante PDF',
      sendWhatsappNotice: 'Notificar por WhatsApp',
      newBookingBtn: 'Realizar otra reserva',
      lookupPlaceholder: 'Ingrese su código (Ej. HG-A1B2C3)',
      lookupBtn: 'Consultar Reserva',
      requestModBtn: 'Solicitar Modificación',
      requestCancelBtn: 'Solicitar Cancelación',
      modPlaceholder: 'Indique el cambio de fecha, hora, vuelo o motivo de cancelación...',
      sendRequestBtn: 'Enviar Solicitud',
      statusLabels: {
        pendiente: 'Pendiente',
        confirmada: 'Confirmada',
        en_proceso: 'En proceso',
        completada: 'Completada',
        cancelada: 'Cancelada',
      },
    },
    directories: {
      searchHotels: 'Buscar hotel por nombre, zona o ciudad...',
      allProvinces: 'Todas las provincias',
      allCities: 'Todas las ciudades',
      allRegions: 'Todas las regiones',
      showingHotels: 'hoteles verificados en Panamá',
      setAsOrigin: 'Usar como Origen',
      setAsDestination: 'Usar como Destino',
      quoteTransfer: 'Cotizar Transporte',
      quoteFromHere: 'Recoger aquí',
      quoteToHere: 'Ir aquí',
      bookTour: 'Reservar Tour',
      viewItinerary: 'Ver itinerario completo',
      hideItinerary: 'Ocultar itinerario',
      hoursUnit: 'horas',
      fromPrice: '1–2 pasajeros',
      extraPax: 'por pasajero adicional',
      showMore: 'Mostrar más hoteles',
      showLess: 'Mostrar menos',
      noResults: 'No se encontraron resultados con ese filtro.',
    },
    rates: {
      routeCol: 'Ruta Oficial Configurada',
      pax1_2: '1–2 Pax',
      pax3: '3 Pax',
      pax4: '4 Pax',
      pax5: '5 Pax',
      pax6: '6 Pax',
      roundtripCol: 'Dto. Ida/Vuelta',
      actionCol: 'Acción',
      otherDestinationsTitle: 'Otros Destinos desde Aeropuerto de Tocumen (PTY)',
      toursRatesTitle: 'Tarifas de Tours Privados',
      promosTitle: 'Promociones Activas',
      customRouteNote: 'Las tarifas se aplican estrictamente a cada ruta configurada. Si su ruta no aparece, el cotizador mostrará «Solicitar cotización».',
    },
    contact: {
      name: 'Nombre completo',
      email: 'Correo electrónico',
      phone: 'Teléfono / WhatsApp',
      country: 'País',
      subject: 'Asunto',
      message: 'Mensaje o consulta',
      sendBtn: 'Enviar Consulta',
      sentOk: 'Su mensaje ha sido guardado y enviado correctamente. Le responderemos a la brevedad.',
      mapTitle: 'Mapa Interactivo de Cobertura Nacional',
      mapHint: 'Haga clic en cualquier aeropuerto, puerto o provincia para explorar o cotizar traslado.',
      directWhatsapp: 'Chatear por WhatsApp ahora',
      rucLabel: 'RUC Comercial',
      domainLabel: 'Dominio Oficial',
    },
    footer: {
      rights: 'Todos los derechos reservados.',
      ownerPanel: 'Acceso Administrativo',
      whatsappFloat: 'WhatsApp VIP',
    },
  },
  en: {
    seoTitle: 'H.G. Travel & Tours Panama | VIP Private Transfers & Exclusive Tours',
    seoDescription:
      'Premium VIP private transportation in Panama: Tocumen Airport transfers, hotels, Colon 2000 cruise port, Coronado, and private tours in a 2026 GAC GS8 4WD.',
    nav: {
      home: 'Home',
      transfers: 'Private Transfers',
      airports: 'Airports',
      hotels: 'Hotels',
      destinations: 'Destinations',
      tours: 'Private Tours',
      rates: 'Rates',
      book: 'Book Now',
      about: 'About Us',
      contact: 'Contact',
      admin: 'Owner Admin',
    },
    hero: {
      badge: 'VIP Premium Service · Republic of Panama',
      ctaBook: 'Book Now',
      ctaQuote: 'Quote My Transfer',
      ctaFind: 'Find Us',
      fleetTag: '2026 Flagship Vehicle',
      fleetSpec: '2026 GAC GS8 New Speed Silver 4WD · Black leather interior · Panoramic roof',
      trustLine: '24/7 Executive Dispatch · Tax ID 4-705-1452 DV 83 · WhatsApp +507 6893-8639',
    },
    sections: {
      servicesTitle: 'Executive & Tourist Services',
      servicesSubtitle: 'Private mobility solutions engineered around punctuality, discretion, and first-class comfort.',
      advantagesTitle: 'The H.G. Travel VIP Standard',
      advantagesSubtitle: 'Every journey includes complimentary amenities and continuous dispatch monitoring.',
      fleetTitle: 'Executive Fleet',
      fleetSubtitle: 'Modern climate-controlled vehicles with certified maintenance and scalable group capacity.',
      quoteTitle: 'Instant Quote Engine & Reservations',
      quoteSubtitle: 'Calculate official route pricing immediately or request a bespoke quote and manage your booking code.',
      airportsTitle: 'Airports & Maritime Terminals',
      airportsSubtitle: 'Direct coverage across all major domestic and international airports and cruise terminals in Panama.',
      portsTitle: 'Ports & Cruise Terminals',
      portsSubtitle: 'Precision timing for cruise embarkations, shore excursions, and maritime executives.',
      hotelsTitle: 'Complete Panama Hotel Directory',
      hotelsSubtitle: 'Over 150 verified hotels organized by province, city, and district. Select any property as pickup or drop-off.',
      destinationsTitle: 'Tourist Destinations Directory',
      destinationsSubtitle: 'Explore the Panama Canal, Caribbean coast, Pacific beaches, rainforest, and highlands via private vehicle.',
      toursTitle: 'Exclusive Private Tours',
      toursSubtitle: 'Curated private itineraries with a professional chauffeur aboard our flagship VIP SUV.',
      ratesTitle: 'Official Reference Rate Card',
      ratesSubtitle: 'Transparent per-route and per-passenger pricing. Unlisted routes display an instant Request Quote workflow.',
      aboutTitle: 'About H.G. Travel & Tours Panama',
      faqTitle: 'Frequently Asked Questions',
      termsTitle: 'Terms of Service',
      contactTitle: 'Contact & Nationwide Coverage Map',
      contactSubtitle: 'Direct owner support via WhatsApp, email, or inquiry form.',
      paymentTitle: 'Accepted Payment Methods',
      paymentSubtitle: 'Flexible options for full payment, booking deposit, or pay upon arrival.',
    },
    advantages: [
      'Private service',
      'Personalized attention',
      'Live trip monitoring',
      'Guaranteed punctuality',
      'Onboard WiFi',
      'Complimentary water',
      'Climate-controlled vehicles',
      'Advance reservations',
      'Door-to-door service',
    ],
    quote: {
      tabNew: 'New Booking / Quote',
      tabLookup: 'Lookup / Modify Booking',
      serviceType: 'Service type',
      tripMode: 'Trip mode',
      oneWay: 'One-way',
      roundTrip: 'Round-trip',
      hourly: 'Hourly charter',
      tourMode: 'Private tour',
      hoursCount: 'Hours requested',
      selectTour: 'Select Private Tour',
      origin: 'Pickup location (Origin)',
      destination: 'Drop-off location (Destination)',
      customAddressBtn: 'Enter custom address',
      listSelectBtn: 'Choose from directory',
      customAddressPlaceholder: 'E.g. Paitilla Tower, Costa del Este street address...',
      searchLocationPlaceholder: 'Search airport, port, hotel, or destination...',
      date: 'Service date',
      time: 'Pickup time',
      passengers: 'Number of passengers',
      luggage: 'Luggage pieces',
      flightNumber: 'Flight number (optional)',
      promoCode: 'Promo code',
      applyPromo: 'Apply',
      clientName: 'Full client name',
      clientCountry: 'Country of residence',
      clientEmail: 'Email address',
      clientPhone: 'Phone / WhatsApp',
      notes: 'Notes or special requests',
      paymentMethod: 'Preferred payment method',
      paymentMode: 'Payment option',
      payFull: 'Full payment',
      payDeposit: 'Reservation deposit',
      payArrival: 'Pay upon arrival / Cash',
      estimatedTotal: 'Calculated fare',
      depositDue: 'Deposit required',
      balanceDue: 'Balance due',
      requestQuoteLabel: 'Request Quote',
      requestQuoteNote: 'No fixed automatic tariff is configured for this specific route. Submit your request for an immediate quote.',
      submitBooking: 'Confirm & Submit Reservation',
      submitting: 'Saving reservation...',
      bookingConfirmedTitle: 'Reservation Saved to Database',
      bookingCodeLabel: 'Unique Booking Code',
      downloadVoucher: 'Download PDF Voucher',
      sendWhatsappNotice: 'Notify via WhatsApp',
      newBookingBtn: 'Create another booking',
      lookupPlaceholder: 'Enter booking code (e.g. HG-A1B2C3)',
      lookupBtn: 'Lookup Booking',
      requestModBtn: 'Request Modification',
      requestCancelBtn: 'Request Cancellation',
      modPlaceholder: 'Describe requested date, time, flight change, or cancellation reason...',
      sendRequestBtn: 'Submit Request',
      statusLabels: {
        pendiente: 'Pending',
        confirmada: 'Confirmed',
        en_proceso: 'In Progress',
        completada: 'Completed',
        cancelada: 'Cancelled',
      },
    },
    directories: {
      searchHotels: 'Search hotel by name, zone, or city...',
      allProvinces: 'All provinces',
      allCities: 'All cities',
      allRegions: 'All regions',
      showingHotels: 'verified hotels in Panama',
      setAsOrigin: 'Set as Origin',
      setAsDestination: 'Set as Destination',
      quoteTransfer: 'Quote Transfer',
      quoteFromHere: 'Pickup here',
      quoteToHere: 'Drop-off here',
      bookTour: 'Book Tour',
      viewItinerary: 'View full itinerary',
      hideItinerary: 'Hide itinerary',
      hoursUnit: 'hours',
      fromPrice: '1–2 passengers',
      extraPax: 'per additional passenger',
      showMore: 'Show more hotels',
      showLess: 'Show fewer',
      noResults: 'No matching entries found.',
    },
    rates: {
      routeCol: 'Configured Official Route',
      pax1_2: '1–2 Pax',
      pax3: '3 Pax',
      pax4: '4 Pax',
      pax5: '5 Pax',
      pax6: '6 Pax',
      roundtripCol: 'Round-Trip Disc.',
      actionCol: 'Action',
      otherDestinationsTitle: 'Other Destinations from Tocumen Airport (PTY)',
      toursRatesTitle: 'Private Tour Rates',
      promosTitle: 'Active Promotions',
      customRouteNote: 'Rates apply strictly to their configured routes. Unlisted routes display «Request Quote» in the calculator.',
    },
    contact: {
      name: 'Full name',
      email: 'Email address',
      phone: 'Phone / WhatsApp',
      country: 'Country',
      subject: 'Subject',
      message: 'Message or inquiry',
      sendBtn: 'Send Inquiry',
      sentOk: 'Your inquiry has been saved and delivered. We will respond promptly.',
      mapTitle: 'Interactive Nationwide Coverage Map',
      mapHint: 'Click any airport, port, or province marker to explore or start a quote.',
      directWhatsapp: 'Chat on WhatsApp now',
      rucLabel: 'Business Tax ID (RUC)',
      domainLabel: 'Official Domain',
    },
    footer: {
      rights: 'All rights reserved.',
      ownerPanel: 'Admin Portal',
      whatsappFloat: 'VIP WhatsApp',
    },
  },
};
