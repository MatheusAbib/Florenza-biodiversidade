const fs = require('node:fs');
const path = require('node:path');

const source = process.env.FLORENZA_FLORA_DIR;
const output = path.resolve('public/data/flora-brasil');

function readTable(name) {
    const lines = fs.readFileSync(
        path.join(source, name), 'utf8'
    ).replace(/^\uFEFF/, '').split(/\r?\n/);

    const headers = lines.shift().split('\t');

    return lines.filter(Boolean).map(line => {
        const values = line.split('\t');

        return Object.fromEntries(
            headers.map((header, index) => [
                header,
                values[index] || ''
            ])
        );
    });
}

function normalize(value) {
    return String(value || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        .replace(/\s+/g, ' ');
}

function parse(value) {
    try {
        const result = JSON.parse(value);
        return result && typeof result === 'object'
            ? result
            : {};
    } catch {
        return {};
    }
}

function append(target, value) {
    for (const item of Array.isArray(value) ? value : [value]) {
        if (typeof item === 'string' && item.trim()) {
            const clean = item.trim();

            if (!target.includes(clean)) {
                target.push(clean);
            }
        }
    }
}

function canonical(item) {
    return `${item.genus} ${item.specificEpithet}`.trim();
}

const taxa = readTable('taxon.txt').filter(
    item =>
        item.kingdom === 'Plantae' &&
        item.taxonRank === 'ESPECIE' &&
        item.genus &&
        item.specificEpithet &&
        item.genus !== 'NA'
);

const accepted = taxa.filter(
    item => item.taxonomicStatus === 'NOME_ACEITO'
);

const records = new Map();

for (const item of accepted) {
    records.set(item.id, {
        id: item.id,
        scientificName: canonical(item),
        acceptedName: item.scientificName,
        authorship: item.scientificNameAuthorship,
        family: item.family,
        genus: item.genus,
        synonyms: [],
        commonNames: [],
        origin: [],
        endemism: [],
        states: [],
        domains: [],
        lifeForms: [],
        habitats: [],
        vegetationTypes: [],
        sourceUrl: item.references
    });
}

for (const item of taxa) {
    if (item.taxonomicStatus !== 'SINONIMO') {
        continue;
    }

    const record = records.get(item.acceptedNameUsageID);

    if (record) {
        append(record.synonyms, canonical(item));
    }
}

for (const item of readTable('distribution.txt')) {
    const record = records.get(item.id);

    if (!record) continue;

    const remarks = parse(item.occurrenceRemarks);

    append(record.origin, item.establishmentMeans);
    append(record.endemism, remarks.endemism);
    append(record.domains, remarks.phytogeographicDomain);

    if (/^BR-[A-Z]{2}$/.test(item.locationID)) {
        append(record.states, item.locationID.slice(3));
    }
}

for (const item of readTable('speciesprofile.txt')) {
    const record = records.get(item.id);

    if (!record) continue;

    const profile = parse(item.lifeForm);

    append(record.lifeForms, profile.lifeForm);
    append(record.habitats, profile.habitat);
    append(record.vegetationTypes, profile.vegetationType);

    if (item.habitat && !item.habitat.startsWith('{')) {
        append(record.habitats, item.habitat);
    }
}

for (const item of readTable('vernacularname.txt')) {
    const record = records.get(item.id);

    if (record && normalize(item.language) === 'portugues') {
        append(record.commonNames, item.vernacularName);
    }
}

const groups = new Map();
const index = new Map();

for (const record of records.values()) {
    const letter = normalize(record.genus).charAt(0);

    if (!groups.has(letter)) {
        groups.set(letter, []);
    }

    groups.get(letter).push(record);

    for (const name of [
        record.scientificName,
        ...record.synonyms
    ]) {
        const key = normalize(name);

        if (!index.has(key)) {
            index.set(key, new Map());
        }

        index.get(key).set(record.id, {
            id: record.id,
            letter
        });
    }
}

fs.mkdirSync(output, { recursive: true });

for (const [letter, entries] of groups) {
    entries.sort((a, b) =>
        a.scientificName.localeCompare(b.scientificName)
    );

    fs.writeFileSync(
        path.join(output, `${letter}.json`),
        JSON.stringify(entries),
        'utf8'
    );
}

const indexGroups = {};

for (const [name, candidates] of index) {
    const letter = name.charAt(0);

    if (!indexGroups[letter]) {
        indexGroups[letter] = {};
    }

    indexGroups[letter][name] = [...candidates.values()];
}

for (const [letter, entries] of Object.entries(indexGroups)) {
    fs.writeFileSync(
        path.join(output, `index-${letter}.json`),
        JSON.stringify(entries),
        'utf8'
    );
}

const labels = JSON.parse(
    fs.readFileSync(
        'public/models/plant-recognizer/labels.json',
        'utf8'
    )
).labels;

const all = [...records.values()];

const matched = labels.flatMap(label => {
    const candidates = index.get(normalize(label.name));

    if (!candidates || candidates.size !== 1) {
        return [];
    }

    const match = [...candidates.values()][0];

    return [records.get(match.id)];
});

function hasDistribution(item) {
    return Boolean(
        item.states.length ||
        item.domains.length ||
        item.origin.length ||
        item.endemism.length
    );
}

function hasProfile(item) {
    return Boolean(
        item.lifeForms.length ||
        item.habitats.length ||
        item.vegetationTypes.length
    );
}

const metadata = {
    source: 'Flora e Funga do Brasil',
    institution: 'Jardim Botanico do Rio de Janeiro',
    sourceUrl: 'https://ipt.jbrj.gov.br/jbrj/resource?r=lista_especies_flora_brasil',
    generatedAt: new Date().toISOString(),
    species: all.length,
    indexedNames: index.size,
    ambiguousNames: [...index.values()].filter(
        candidates => candidates.size > 1
    ).length,
    withDistribution: all.filter(hasDistribution).length,
    withProfile: all.filter(hasProfile).length,
    withCommonNames: all.filter(
        item => item.commonNames.length
    ).length,
    modelCoverage: {
        total: labels.length,
        matched: matched.length,
        withDistribution: matched.filter(hasDistribution).length,
        withProfile: matched.filter(hasProfile).length,
        withCommonNames: matched.filter(
            item => item.commonNames.length
        ).length
    }
};

fs.writeFileSync(
    path.join(output, 'metadata.json'),
    JSON.stringify(metadata, null, 2),
    'utf8'
);

if (fs.existsSync(path.join(source, 'eml.xml'))) {
    fs.copyFileSync(
        path.join(source, 'eml.xml'),
        path.join(output, 'source-eml.xml')
    );
}

console.log(JSON.stringify(metadata, null, 2));