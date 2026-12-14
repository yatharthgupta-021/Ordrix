import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

function makeRestaurantIcon(selected) {
  return L.divIcon({
    className: 'ordrix-div-icon',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:#D97745;border:2.5px solid #FFFFFF;box-shadow:0 2px 6px rgba(32,33,36,0.28);display:flex;align-items:center;justify-content:center;color:#FFFFFF;font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;${
      selected ? 'outline:2px solid #D97745;' : ''
    }">R</div>`,
  });
}

function makeCustomerIcon() {
  return L.divIcon({
    className: 'ordrix-div-icon',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    html: `<div style="width:24px;height:24px;border-radius:9999px;background:#202124;border:2px solid #FFFFFF;box-shadow:0 2px 6px rgba(32,33,36,0.28);display:flex;align-items:center;justify-content:center;color:#FFFFFF;font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:700;">C</div>`,
  });
}

function makeRiderIcon(isMismatch, isActive) {
  if (isMismatch) {
    return L.divIcon({
      className: 'ordrix-div-icon',
      iconSize: [24, 24],
      iconAnchor: [12, 12],
      html: `<div style="width:18px;height:18px;border-radius:9999px;background:#A63A3A;border:2.5px solid #FFFFFF;box-shadow:0 2px 6px rgba(166,58,58,0.45);"></div>`,
    });
  }
  const color = isActive ? '#758579' : '#2E6B4E';
  return L.divIcon({
    className: 'ordrix-div-icon',
    iconSize: [20, 20],
    iconAnchor: [10, 10],
    html: `<div style="width:14px;height:14px;border-radius:9999px;background:${color};border:2px solid #FFFFFF;box-shadow:0 2px 5px rgba(32,33,36,0.28);"></div>`,
  });
}

export default function ChennaiMap({
  markers = [],
  selectedOrderId = null,
  selectedRoutePoints = [],
  selectedOrderDetail = null,
  onSelectOrder,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [13.025, 80.225],
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    markers.forEach((m) => {
      const isSelected = Number(m.order_id) === Number(selectedOrderId);
      const isMismatch = m.address_match_status === 'MISMATCH';
      const isActive = !['DELIVERED', 'CANCELLED'].includes(m.order_status);

      const lat = m.delivered_lat || m.rider_lat || m.customer_lat || m.restaurant_lat;
      const lng = m.delivered_lng || m.rider_lng || m.customer_lng || m.restaurant_lng;
      if (!lat || !lng) return;

      const marker = L.marker([Number(lat), Number(lng)], {
        icon: makeRiderIcon(isMismatch, isActive),
      });

      marker.bindTooltip(
        `<div style="font-family:'Inter',sans-serif;font-size:12px;">
          <strong>Order #${m.order_id}</strong> • ${m.order_status}<br/>
          <span>${m.restaurant_name} → ${m.customer_name}</span><br/>
          ${m.partner_name ? `<span>Rider: ${m.partner_name}</span>` : '<span>Unassigned</span>'}
          ${isMismatch ? '<br/><strong style="color:#A63A3A;">GEO-FENCE MISMATCH</strong>' : ''}
        </div>`,
        { direction: 'top', offset: [0, -8] }
      );

      marker.on('click', () => {
        if (onSelectOrder) onSelectOrder(m.order_id);
      });

      marker.addTo(group);

      if (isSelected && m.restaurant_lat && m.restaurant_lng) {
        L.marker([m.restaurant_lat, m.restaurant_lng], {
          icon: makeRestaurantIcon(true),
        })
          .bindTooltip(`Restaurant: ${m.restaurant_name}`)
          .addTo(group);

        if (m.customer_lat && m.customer_lng) {
          L.marker([m.customer_lat, m.customer_lng], {
            icon: makeCustomerIcon(),
          })
            .bindTooltip(`Target Address: ${m.delivery_address} (${m.pincode})`)
            .addTo(group);
        }
      }
    });

    if (selectedOrderDetail) {
      const pathCoords = [];
      if (selectedOrderDetail.restaurant_lat && selectedOrderDetail.restaurant_lng) {
        pathCoords.push([selectedOrderDetail.restaurant_lat, selectedOrderDetail.restaurant_lng]);
        L.marker([selectedOrderDetail.restaurant_lat, selectedOrderDetail.restaurant_lng], {
          icon: makeRestaurantIcon(true),
        })
          .bindTooltip(`Pickup: ${selectedOrderDetail.restaurant_name}`)
          .addTo(group);
      }

      selectedRoutePoints.forEach((pt) => {
        pathCoords.push([Number(pt.latitude), Number(pt.longitude)]);
        L.circleMarker([Number(pt.latitude), Number(pt.longitude)], {
          radius: 4.5,
          color: '#758579',
          fillColor: '#FFFFFF',
          fillOpacity: 1,
          weight: 2,
        })
          .bindTooltip(`${pt.tracking_status}: ${pt.current_location} (${pt.last_updated})`)
          .addTo(group);
      });

      if (selectedOrderDetail.customer_lat && selectedOrderDetail.customer_lng) {
        L.marker([selectedOrderDetail.customer_lat, selectedOrderDetail.customer_lng], {
          icon: makeCustomerIcon(),
        })
          .bindTooltip(`Customer Target: ${selectedOrderDetail.delivery_address}`)
          .addTo(group);

        if (selectedRoutePoints.length === 0) {
          pathCoords.push([selectedOrderDetail.customer_lat, selectedOrderDetail.customer_lng]);
        }
      }

      if (pathCoords.length >= 2) {
        const line = L.polyline(pathCoords, {
          color: '#758579',
          weight: 3,
          opacity: 0.9,
          dashArray: '6 4',
        }).addTo(group);
        map.fitBounds(line.getBounds(), { padding: [45, 45], maxZoom: 14 });
      } else if (pathCoords.length === 1) {
        map.setView(pathCoords[0], 13);
      }
    }
  }, [markers, selectedOrderId, selectedRoutePoints, selectedOrderDetail, onSelectOrder]);

  return (
    <div className="relative w-full h-full min-h-[360px] rounded-lg overflow-hidden border border-[#E8E7E2] dark:border-[#32353B]">
      <div ref={containerRef} className="w-full h-full min-h-[360px]" />
      <div className="absolute bottom-3 left-3 z-[400] bg-white/95 dark:bg-[#202124]/95 border border-[#E8E7E2] dark:border-[#32353B] rounded-md px-3 py-1.5 shadow-sm text-[11px] flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#202124] dark:text-[#F1F1EE]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#D97745]" /> Restaurant
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium text-[#202124] dark:text-[#F1F1EE]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#202124] dark:bg-[#F1F1EE]" /> Customer Pin
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium text-[#202124] dark:text-[#F1F1EE]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#758579]" /> Active Rider
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium text-[#202124] dark:text-[#F1F1EE]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#A63A3A]" /> Mismatch Alert
        </span>
      </div>
    </div>
  );
}
