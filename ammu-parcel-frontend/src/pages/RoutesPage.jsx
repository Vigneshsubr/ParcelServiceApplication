import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Plus,
  Printer,
  Route as RouteIcon,
  Save,
  Trash2,
} from 'lucide-react';
import { getRouteSheet, listRoutes, updateRouteStops } from '../api/parcelApi';
import FloatingDecor from '../components/FloatingDecor';
import SubmitTruckButton from '../components/SubmitTruckButton';

export default function RoutesPage({ onOpenReceipt }) {
  const [routes, setRoutes] = useState([]);
  const [selectedRouteId, setSelectedRouteId] = useState(null);
  const [dateFilter, setDateFilter] = useState('');
  const [sheet, setSheet] = useState(null);

  const [driverName, setDriverName] = useState('');
  const [vehicleNo, setVehicleNo] = useState('');
  const [stopsDraft, setStopsDraft] = useState([]);
  const [newStopName, setNewStopName] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    listRoutes()
      .then((rows) => {
        if (!active) return;
        setRoutes(rows);
        if (rows.length > 0) {
          setSelectedRouteId((prev) => prev || rows[0].id);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load routes.');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedRouteId) return;
    let active = true;
    getRouteSheet(selectedRouteId, dateFilter)
      .then((data) => {
        if (!active) return;
        setSheet(data);
        setDriverName(data.route.driverName || '');
        setVehicleNo(data.route.vehicleNo || '');
        setStopsDraft(data.route.stops.map((s) => s.areaName));
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load route sheet.');
      });
    return () => {
      active = false;
    };
  }, [selectedRouteId, dateFilter, reloadTick]);

  function moveStop(index, delta) {
    const target = index + delta;
    if (target < 0 || target >= stopsDraft.length) return;
    setStopsDraft((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  }

  function removeStop(index) {
    setStopsDraft((prev) => prev.filter((_, idx) => idx !== index));
  }

  function addStop() {
    const trimmed = newStopName.trim();
    if (!trimmed) return;
    if (stopsDraft.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setError(`Stop "${trimmed}" is already in this route.`);
      return;
    }
    setError('');
    setStopsDraft((prev) => [...prev, trimmed]);
    setNewStopName('');
  }

  async function handleSaveRoute() {
    if (!selectedRouteId) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const updated = await updateRouteStops(selectedRouteId, {
        driverName: driverName.trim(),
        vehicleNo: vehicleNo.trim(),
        stops: stopsDraft,
      });
      setRoutes((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setNotice(`Saved stop order for ${updated.name}.`);
      setReloadTick((t) => t + 1);
    } catch (err) {
      setError(err.message || 'Failed to save route stops.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header no-print">
        <div>
          <h1 className="page-title">Routes &amp; Route Sheet</h1>
          <p className="page-subtitle">
            Edit delivery stop order and print route manifests for drivers.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="seg-group">
            {routes.map((r) => (
              <button
                key={r.id}
                type="button"
                className={`seg-btn ${selectedRouteId === r.id ? 'active' : ''}`}
                style={{ minWidth: '100px' }}
                onClick={() => {
                  setNotice('');
                  setSelectedRouteId(r.id);
                }}
              >
                {r.name}
              </button>
            ))}
          </div>

          <input
            type="date"
            className="input"
            aria-label="Route sheet date filter"
            style={{ width: 'auto' }}
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />

          <button
            type="button"
            className="btn btn-primary"
            disabled={!sheet}
            onClick={() => window.print()}
          >
            <Printer size={16} />
            Print Route Sheet
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error no-print" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-sm btn-secondary" onClick={() => setError('')}>
            Dismiss
          </button>
        </div>
      )}

      {notice && (
        <div className="alert alert-success no-print" role="status">
          <span>{notice}</span>
          <button type="button" className="btn btn-sm btn-secondary" onClick={() => setNotice('')}>
            OK
          </button>
        </div>
      )}

      <div className="route-layout">
        {/* Left: Editable Stop Order (hidden on print) */}
        <section className="card no-print">
          <FloatingDecor variant="card" />
          <h2 style={{ margin: '0 0 12px', fontSize: '1.08rem', color: 'var(--navy-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <RouteIcon size={18} />
            Edit Stop Order
          </h2>

          <div className="form-grid" style={{ marginBottom: '14px' }}>
            <div className="form-field">
              <label className="form-label" htmlFor="routeDriver">
                Driver Name
              </label>
              <input
                id="routeDriver"
                className="input"
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="routeVehicle">
                Vehicle No
              </label>
              <input
                id="routeVehicle"
                className="input"
                value={vehicleNo}
                onChange={(e) => setVehicleNo(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
            {stopsDraft.map((stop, idx) => (
              <div key={`${stop}-${idx}`} className="route-stop-edit-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span className="route-stop-num tabular">{idx + 1}</span>
                  <strong>{stop}</strong>
                </div>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    aria-label={`Move ${stop} up`}
                    disabled={idx === 0}
                    onClick={() => moveStop(idx, -1)}
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    aria-label={`Move ${stop} down`}
                    disabled={idx === stopsDraft.length - 1}
                    onClick={() => moveStop(idx, 1)}
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    aria-label={`Remove ${stop}`}
                    disabled={stopsDraft.length <= 1}
                    onClick={() => removeStop(idx)}
                  >
                    <Trash2 size={14} color="#dc2626" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
            <input
              className="input"
              placeholder="Add stop area..."
              value={newStopName}
              onChange={(e) => setNewStopName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addStop();
                }
              }}
            />
            <button type="button" className="btn btn-secondary" onClick={addStop}>
              <Plus size={15} />
              Add
            </button>
          </div>

          <SubmitTruckButton
            type="button"
            className="btn btn-primary"
            style={{ width: '100%' }}
            loading={saving}
            disabled={stopsDraft.length === 0}
            loadingLabel="Saving route..."
            onClick={handleSaveRoute}
          >
            <Save size={16} />
            Save Stop Order
          </SubmitTruckButton>
        </section>

        {/* Right / Full Print Area: Route Sheet */}
        {sheet && (
          <section className="card route-sheet-card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '12px',
                borderBottom: '3px solid var(--orange-primary)',
                paddingBottom: '12px',
                marginBottom: '16px',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--orange-hover)', letterSpacing: '0.06em' }}>
                  AMMU PARCEL SERVICE — ROUTE SHEET
                </div>
                <h2 style={{ margin: '4px 0 0', fontSize: '1.35rem', color: '#0f172a' }}>
                  {sheet.route.name}
                </h2>
                <div style={{ fontSize: '0.84rem', color: '#475569', marginTop: '3px' }}>
                  Driver: <strong>{sheet.route.driverName || '—'}</strong> • Vehicle:{' '}
                  <strong>{sheet.route.vehicleNo || '—'}</strong> •{' '}
                  {sheet.date ? `Date: ${sheet.date}` : 'Active (Booked & Out)'}
                </div>
              </div>

              <div style={{ textAlign: 'right', fontSize: '0.85rem' }} className="tabular">
                <div>
                  <strong>{sheet.totalParcels}</strong> Parcels • <strong>{sheet.totalBoxes}</strong> Boxes
                </div>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--navy-primary)' }}>
                  Total: ₹{Number(sheet.totalAmount).toFixed(2)}
                </div>
              </div>
            </div>

            {sheet.stops.map((stop) => (
              <div key={stop.areaName} style={{ marginBottom: '18px' }}>
                <div className="route-stop-banner">
                  <span>
                    Stop #{stop.stopOrder}: <strong>{stop.areaName}</strong>
                  </span>
                  <span className="tabular" style={{ fontSize: '0.8rem' }}>
                    {stop.parcels.length} parcel{stop.parcels.length === 1 ? '' : 's'}
                  </span>
                </div>

                {stop.parcels.length === 0 ? (
                  <div style={{ padding: '10px 12px', fontSize: '0.84rem', color: '#64748b', border: '1px dashed #cbd5e1', borderTop: 'none', borderRadius: '0 0 10px 10px' }}>
                    No parcels for {stop.areaName}.
                  </div>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Parcel</th>
                          <th>Shop</th>
                          <th>Address</th>
                          <th>Boxes</th>
                          <th>Amount</th>
                          <th>Payment</th>
                          <th>Sign</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stop.parcels.map((p) => (
                          <tr key={p.parcelNo}>
                            <td>
                              <button
                                type="button"
                                className="parcel-link-btn tabular"
                                onClick={() => onOpenReceipt?.(p.parcelNo)}
                              >
                                {p.parcelNo}
                              </button>
                            </td>
                            <td style={{ fontWeight: 600 }}>{p.shopName}</td>
                            <td>{p.receiverAddr}</td>
                            <td className="tabular">{p.boxCount}</td>
                            <td className="tabular" style={{ fontWeight: 700 }}>
                              ₹{Number(p.amount).toFixed(0)}
                            </td>
                            <td>
                              {p.paymentType}
                              {p.paymentMode ? ` (${p.paymentMode})` : ''}
                            </td>
                            <td style={{ minWidth: '64px', borderBottom: '1px solid #cbd5e1' }} />
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
