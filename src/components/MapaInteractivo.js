'use client';

import { useEffect, useRef } from 'react';

export default function MapaInteractivo({ propiedades = [], centro = [-12.118, -76.988], zoom = 13 }) {
  const mapRef = useRef(null);
  const instanceRef = useRef(null);

  useEffect(() => {
    let cancelado = false;

    async function cargarMapa() {
      const L = (await import('leaflet')).default;
      if (cancelado || !mapRef.current) return;

      if (instanceRef.current) {
        instanceRef.current.remove();
        instanceRef.current = null;
      }

      const map = L.map(mapRef.current, {
        zoomAnimation: false,
        fadeAnimation: false,
        markerZoomAnimation: false,
        inertia: false,
      }).setView(centro, zoom, { animate: false });
      instanceRef.current = map;


      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
      }).addTo(map);

      const bounds = [];

      propiedades.forEach((prop) => {
        const lat = Number(prop.latitud);
        const lng = Number(prop.longitud);
        if (!lat || !lng) return;

        bounds.push([lat, lng]);
        const precio = Number(prop.precio_base || 0);
        const precioCorto = precio >= 1000000
          ? `${(precio / 1000000).toFixed(2)}M`
          : precio >= 1000
            ? `${Math.round(precio / 1000)}K`
            : precio;
        const simbolo = prop.moneda === 'PEN' || prop.moneda === 'S/' ? 'S/' : 'USD $';
        const estadoPub = String(prop.estado_publicacion || '').toLowerCase();
        const esVendida = estadoPub.includes('vendid');
        const esAlquiler = String(prop.tipo_anuncio || '').toLowerCase().includes('alquiler');
        const colorPin = esVendida ? '#d97706' : esAlquiler ? '#ea580c' : '#002e50';


        const iconoBurbuja = L.divIcon({
          className: 'custom-price-pin',
          html: `<div style="background:${colorPin};color:#fff;font-weight:800;font-size:11px;padding:4px 8px;border-radius:999px;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);white-space:nowrap;display:inline-block;">${simbolo}${precioCorto}</div>`,
          iconSize:[44, 22],
          iconAnchor:[22, 11],
        });

        const baseCloud = process.env.NEXT_PUBLIC_CLOUDINARY_URL || 'https://res.cloudinary.com/obw6ciov/image/upload/';
        const fotosPopup = Array.isArray(prop.galeria_fotos) && prop.galeria_fotos.length > 0
          ? prop.galeria_fotos.slice(0, 5).map((f) => (f.startsWith('http') ? f : `${baseCloud}${f}`))
          : [];
        const slugUrl = `/propiedad/${String(prop.titulo || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${prop.propiedad_id}`;
  
        const contenedorPopup = document.createElement('div');
        contenedorPopup.style.cssText = 'width:215px;font-family:sans-serif;';
  
        let idxActual = 0;
  
        if (fotosPopup.length > 0) {
          const cajaFoto = document.createElement('div');
          cajaFoto.style.cssText = 'position:relative;width:100%;height:115px;margin-bottom:6px;border-radius:6px;overflow:hidden;';
  
          const enlaceFoto = document.createElement('a');
          enlaceFoto.href = slugUrl;
  
          const imgEl = document.createElement('img');
          imgEl.src = fotosPopup[0];
          imgEl.alt = prop.titulo || 'Propiedad';
          imgEl.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
          enlaceFoto.appendChild(imgEl);
          cajaFoto.appendChild(enlaceFoto);
  
          if (fotosPopup.length > 1) {
            const btnPrev = document.createElement('button');
            btnPrev.type = 'button';
            btnPrev.innerHTML = '&#8249;';
            btnPrev.style.cssText = 'position:absolute;left:5px;top:50%;transform:translateY(-50%);width:24px;height:24px;border-radius:999px;background:rgba(0,0,0,0.65);color:#fff;border:none;font-size:16px;font-weight:bold;cursor:pointer;display:flex;align-items:center;justify-content:center;';
            btnPrev.onclick = (e) => {
              e.preventDefault();
              e.stopPropagation();
              idxActual = (idxActual - 1 + fotosPopup.length) % fotosPopup.length;
              imgEl.src = fotosPopup[idxActual];
            };
  
            const btnNext = document.createElement('button');
            btnNext.type = 'button';
            btnNext.innerHTML = '&#8250;';
            btnNext.style.cssText = 'position:absolute;right:5px;top:50%;transform:translateY(-50%);width:24px;height:24px;border-radius:999px;background:rgba(0,0,0,0.65);color:#fff;border:none;font-size:16px;font-weight:bold;cursor:pointer;display:flex;align-items:center;justify-content:center;';
            btnNext.onclick = (e) => {
              e.preventDefault();
              e.stopPropagation();
              idxActual = (idxActual + 1) % fotosPopup.length;
              imgEl.src = fotosPopup[idxActual];
            };
  
            cajaFoto.appendChild(btnPrev);
            cajaFoto.appendChild(btnNext);
          }
          contenedorPopup.appendChild(cajaFoto);
        }
  
        const infoDiv = document.createElement('div');
        infoDiv.innerHTML = `
          <div style="font-weight:800;font-size:14px;color:${colorPin};">${simbolo}${precio.toLocaleString('en-US')}</div>
          <div style="font-weight:700;font-size:12px;color:#0f172a;margin:2px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${prop.titulo}</div>
          <div style="font-size:11px;color:#475569;margin-bottom:6px;">${prop.habitaciones || 0} dorm. · ${prop.banos || 0} baños · ${prop.area_construida || 0} m²</div>
          <a href="${slugUrl}" style="display:block;text-align:center;background:#006aff;color:#fff;font-weight:700;font-size:11px;padding:5px;border-radius:5px;text-decoration:none;">Ver detalle →</a>
        `;
        contenedorPopup.appendChild(infoDiv);
  
        L.marker([lat, lng], { icon: iconoBurbuja })
          .addTo(map)
          .bindPopup(contenedorPopup, { maxWidth: 235 });
  
      });

      if (bounds.length > 1) {
        const margen = 40;
        map.fitBounds(bounds, { padding: [margen, margen], animate: false });
      }

    }

    cargarMapa();

    return () => {
      cancelado = true;
      if (instanceRef.current) {
        instanceRef.current.stop();
        instanceRef.current.remove();
        instanceRef.current = null;
      }
    };

  }, [propiedades, centro, zoom]);

  return <div ref={mapRef} className="w-full h-full z-0" />;
}
