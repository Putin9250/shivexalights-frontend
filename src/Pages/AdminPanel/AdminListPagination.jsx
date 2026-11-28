import { useState } from "react";

export function useListPagination(items, filter = "") {
  const [pageSize, setPageSize] = useState(10);
  const [position, setPosition] = useState({ filter, page: 0 });
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(position.filter === filter ? position.page : 0, pageCount - 1);
  const start = page * pageSize;
  const end = Math.min(start + pageSize, items.length);
  return {
    rows: items.slice(start, end), total: items.length, start, end, page, pageCount, pageSize,
    go: (next) => setPosition({ filter, page: next }),
    resize: (size) => {
      setPageSize(size);
      setPosition({ filter, page: 0 });
    },
  };
}

export function AdminListPagination({ list, label }) {
  return (
    <div className="admin-list-pagination">
      <label>
        Rows per page
        <select value={list.pageSize} aria-label={"Rows per page for " + label}
          onChange={(event) => list.resize(Number(event.target.value))}>
          {[10, 20, 100].map((size) => <option key={size} value={size}>{size}</option>)}
        </select>
      </label>
      <span role="status">{list.total ? (list.start + 1) + "–" + list.end + " of " + list.total : "0 records"}</span>
      {list.pageCount > 1 && <nav aria-label={label + " pages"}>
        <button type="button" className="btn-secondary" disabled={list.page === 0} onClick={() => list.go(list.page - 1)}>Previous</button>
        <button type="button" className="btn-secondary" disabled={list.page + 1 >= list.pageCount} onClick={() => list.go(list.page + 1)}>Next</button>
      </nav>}
    </div>
  );
}
