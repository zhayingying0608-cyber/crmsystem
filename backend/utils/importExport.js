const XLSX = require('xlsx');

/**
 * 将数据导出为Excel文件
 * @param {Array} data - 要导出的数据数组
 * @param {Array} headers - 表头配置 [{key: 'field', label: '显示名称'}, ...]
 * @param {String} sheetName - 工作表名称
 * @returns {Buffer} Excel文件缓冲区
 */
function exportToExcel(data, headers, sheetName = 'Sheet1') {
  // 创建工作簿
  const wb = XLSX.utils.book_new();
  
  // 准备数据：将对象数组转换为二维数组
  const worksheetData = [];
  
  // 添加表头
  const headerRow = headers.map(h => h.label);
  worksheetData.push(headerRow);
  
  // 添加数据行
  data.forEach(item => {
    const row = headers.map(header => {
      const value = getNestedValue(item, header.key);
      // 处理特殊类型
      if (value === null || value === undefined) return '';
      if (value instanceof Date) return value.toLocaleString('zh-CN');
      if (typeof value === 'object') return JSON.stringify(value);
      return value;
    });
    worksheetData.push(row);
  });
  
  // 创建工作表
  const ws = XLSX.utils.aoa_to_sheet(worksheetData);
  
  // 设置列宽
  const colWidths = headers.map(() => ({ wch: 15 }));
  ws['!cols'] = colWidths;
  
  // 将工作表添加到工作簿
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  
  // 生成Excel文件缓冲区
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}

/**
 * 从Excel文件导入数据
 * @param {Buffer} fileBuffer - Excel文件缓冲区
 * @param {Array} headers - 表头配置 [{key: 'field', label: '显示名称'}, ...]
 * @param {Object} options - 选项 {skipFirstRow: true, validate: function}
 * @returns {Array} 解析后的数据数组
 */
function importFromExcel(fileBuffer, headers, options = {}) {
  const { skipFirstRow = true, validate } = options;
  
  // 读取Excel文件
  const wb = XLSX.read(fileBuffer, { type: 'buffer' });
  const sheetName = wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  
  // 转换为JSON数组
  const rawData = XLSX.utils.sheet_to_json(ws, { header: 1 });
  
  // 如果没有数据，返回空数组
  if (rawData.length === 0) {
    return [];
  }
  
  // 如果跳过第一行（表头），则从第二行开始
  const dataStartIndex = skipFirstRow ? 1 : 0;
  const dataRows = rawData.slice(dataStartIndex);
  
  // 创建字段映射：从表头标签映射到字段key
  const labelToKey = {};
  headers.forEach(header => {
    labelToKey[header.label] = header.key;
  });
  
  // 如果第一行是表头，使用它来映射字段
  let fieldMapping = {};
  if (skipFirstRow && rawData.length > 0) {
    const headerRow = rawData[0];
    headerRow.forEach((label, index) => {
      if (labelToKey[label]) {
        fieldMapping[index] = labelToKey[label];
      }
    });
  } else {
    // 如果没有表头，按顺序映射
    headers.forEach((header, index) => {
      fieldMapping[index] = header.key;
    });
  }
  
  // 转换数据
  const result = [];
  dataRows.forEach((row, rowIndex) => {
    // 跳过空行
    if (row.every(cell => !cell || cell.toString().trim() === '')) {
      return;
    }
    
    const item = {};
    Object.keys(fieldMapping).forEach(colIndex => {
      const fieldKey = fieldMapping[colIndex];
      const value = row[colIndex];
      
      // 处理嵌套字段（如 address.province）
      setNestedValue(item, fieldKey, value);
    });
    
    // 验证数据（如果提供了验证函数）
    if (validate) {
      const validation = validate(item, rowIndex + dataStartIndex + 1);
      if (validation.valid) {
        result.push(item);
      } else {
        item._error = validation.error;
        result.push(item);
      }
    } else {
      result.push(item);
    }
  });
  
  return result;
}

/**
 * 获取嵌套对象的值
 * @param {Object} obj - 对象
 * @param {String} path - 路径，如 'address.province'
 */
function getNestedValue(obj, path) {
  if (!path) return undefined;
  return path.split('.').reduce((current, prop) => {
    return current && current[prop] !== undefined ? current[prop] : undefined;
  }, obj);
}

/**
 * 设置嵌套对象的值
 * @param {Object} obj - 对象
 * @param {String} path - 路径，如 'address.province'
 * @param {*} value - 值
 */
function setNestedValue(obj, path, value) {
  if (!path) return;
  const keys = path.split('.');
  const lastKey = keys.pop();
  const target = keys.reduce((current, key) => {
    if (!current[key]) current[key] = {};
    return current[key];
  }, obj);
  target[lastKey] = value;
}

/**
 * 验证必填字段
 * @param {Object} item - 数据项
 * @param {Array} requiredFields - 必填字段数组
 * @returns {Object} {valid: boolean, error: string}
 */
function validateRequiredFields(item, requiredFields) {
  for (const field of requiredFields) {
    const value = getNestedValue(item, field);
    if (value === undefined || value === null || value === '') {
      return {
        valid: false,
        error: `字段 ${field} 是必填项`
      };
    }
  }
  return { valid: true };
}

module.exports = {
  exportToExcel,
  importFromExcel,
  validateRequiredFields
};

