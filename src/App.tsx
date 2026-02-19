import { useState, useEffect, useRef } from 'react';
import { DataTable } from 'primereact/datatable';
import type { DataTableSelectionMultipleChangeEvent } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { OverlayPanel } from 'primereact/overlaypanel';
import { InputNumber } from 'primereact/inputnumber';
import { Button } from 'primereact/button';
import { Paginator } from 'primereact/paginator';
import type { PaginatorPageChangeEvent } from 'primereact/paginator';
import type { Artwork, ApiResponse } from './types';
import 'primereact/resources/themes/lara-light-cyan/theme.css';
import 'primeicons/primeicons.css';
import './App.css';

const ROWS_PER_PAGE = 12;

function App() {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalRecords, setTotalRecords] = useState(0);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Artwork[]>([]);
  const [rowCount, setRowCount] = useState<number | null>(null);
  const overlayRef = useRef<OverlayPanel>(null);

  const [selectedIds, setSelectedIds] = useState<Map<number, boolean>>(new Map());
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());

  useEffect(() => {
    loadArtworks(page);
  }, [page]);

  const loadArtworks = async (pageNum: number) => {
    setLoading(true);
    try {
      const res = await fetch(
        `https://api.artic.edu/api/v1/artworks?page=${pageNum}&limit=${ROWS_PER_PAGE}`
      );
      const json: ApiResponse = await res.json();
      setArtworks(json.data);
      setTotalRecords(json.pagination.total);
      
      const startIdx = (pageNum - 1) * ROWS_PER_PAGE;
      const selectedRows = json.data.filter((art, i) => {
        const idx = startIdx + i;
        return selectedIds.get(art.id) || selectedIndices.has(idx);
      });
      
      const newIds = new Map(selectedIds);
      selectedRows.forEach(art => {
        if (!newIds.has(art.id)) {
          newIds.set(art.id, true);
        }
      });
      setSelectedIds(newIds);
      setSelected(selectedRows);
    } catch (err) {
      console.error('Failed to fetch artworks:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (e: PaginatorPageChangeEvent) => {
    setPage(e.page + 1);
  };

  const handleSelectionChange = (e: DataTableSelectionMultipleChangeEvent<Artwork[]>) => {
    const newSelection = e.value;
    setSelected(newSelection);
    
    const newIds = new Map(selectedIds);
    const newIndices = new Set(selectedIndices);
    const startIdx = (page - 1) * ROWS_PER_PAGE;
    
    artworks.forEach((art, i) => {
      const idx = startIdx + i;
      const isSelected = newSelection.some(s => s.id === art.id);
      
      if (isSelected) {
        newIds.set(art.id, true);
        newIndices.add(idx);
      } else {
        newIds.delete(art.id);
        newIndices.delete(idx);
      }
    });
    
    setSelectedIds(newIds);
    setSelectedIndices(newIndices);
  };

  const handleCustomSelect = () => {
    if (rowCount === null || rowCount < 0) return;
    
    const newIds = new Map<number, boolean>();
    const newIndices = new Set<number>();
    
    for (let i = 0; i < rowCount && i < totalRecords; i++) {
      newIndices.add(i);
    }
    
    const startIdx = (page - 1) * ROWS_PER_PAGE;
    const selectedRows = artworks.filter((art, i) => {
      const idx = startIdx + i;
      const isSelected = newIndices.has(idx);
      if (isSelected) {
        newIds.set(art.id, true);
      }
      return isSelected;
    });
    
    setSelectedIds(newIds);
    setSelectedIndices(newIndices);
    setSelected(selectedRows);
    overlayRef.current?.hide();
  };

  const first = (page - 1) * ROWS_PER_PAGE;
  const last = Math.min(first + artworks.length, totalRecords);
  const selectedCount = Math.max(selectedIds.size, selectedIndices.size);

  return (
    <div className="app-container">
      <div className="table-header">
        <div className="showing-info">
          Showing {first + 1} to {last} of {totalRecords} entries
        </div>
        <div className="selection-controls">
          <span className="selection-text">Selected: {selectedCount} rows</span>
          <Button
            icon="pi pi-chevron-down"
            onClick={(e) => overlayRef.current?.toggle(e)}
            className="selection-dropdown-btn"
            text
            rounded
          />
        </div>
      </div>

      <OverlayPanel ref={overlayRef}>
        <div className="custom-selection-panel">
          <label htmlFor="rowCount">Select rows:</label>
          <InputNumber
            id="rowCount"
            value={rowCount}
            onValueChange={(e) => setRowCount(e.value ?? null)}
            min={0}
            placeholder="Enter number"
          />
          <Button
            label="Submit"
            icon="pi pi-check"
            onClick={handleCustomSelect}
            size="small"
          />
        </div>
      </OverlayPanel>

      <DataTable
        value={artworks}
        loading={loading}
        selection={selected}
        onSelectionChange={handleSelectionChange}
        dataKey="id"
        className="artwork-table"
        selectionMode="multiple"
      >
        <Column 
          selectionMode="multiple" 
          headerStyle={{ width: '50px' }} 
          frozen
        />
        <Column 
          field="title" 
          header="TITLE"
        />
        <Column 
          field="place_of_origin" 
          header="PLACE OF ORIGIN"
        />
        <Column 
          field="artist_display" 
          header="ARTIST"
        />
        <Column 
          field="inscriptions" 
          header="INSCRIPTIONS"
          body={(rowData) => rowData.inscriptions || 'N/A'}
        />
        <Column 
          field="date_start" 
          header="START DATE"
        />
        <Column 
          field="date_end" 
          header="END DATE"
        />
      </DataTable>

      <div className="table-footer">
        <div className="showing-info">
          Showing {first + 1} to {last} of {totalRecords} entries
        </div>
        <Paginator
          first={first}
          rows={ROWS_PER_PAGE}
          totalRecords={totalRecords}
          onPageChange={handlePageChange}
          template="PrevPageLink PageLinks NextPageLink"
        />
      </div>
    </div>
  );
}

export default App;
