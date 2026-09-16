const sortArr = (arr, key) => {
    return [...arr].sort((a, b) =>
        a[key].localeCompare(b[key], "vi")
    );
};

const filteredArr = (arr, query, key) => {
    const normalizedQuery = normalizeText(query);
    return arr.filter((item) => normalizeText(item[key]).includes(normalizedQuery));
};

const normalizeText = (value) => {
    return value
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/\s+/g, " ");
};

export { sortArr, filteredArr, normalizeText };
