/**
 * Replace template variables in email signature with actual values
 */

interface TemplateVariables {
  brokerPrice?: number;
  dims?: string;
  miles?: number | string;
  eta?: string;
  mc?: string;
  vehicleInfo?: string;
  organizationId?: number | null;
  orderId?: number;
  bidId?: number;
  offerId?: number;
}

/**
 * Replace template variables in HTML template
 * Supports both {{variable}} and {variable} formats
 * 
 * @param template - HTML template with {{variable}} or {variable} placeholders
 * @param variables - Object with variable values to replace
 * @returns HTML string with replaced variables
 */
export function replaceTemplateVariables(template: string, variables: TemplateVariables): string {
  let result = template;

  // Replace both {{brokerPrice}} and {brokerPrice}
  if (variables.brokerPrice !== undefined) {
    const priceValue = `$${variables.brokerPrice.toFixed(2)}`;
    result = result.replace(/\{\{brokerPrice\}\}/g, priceValue);
    result = result.replace(/\{brokerPrice\}/g, priceValue);
  } else {
    result = result.replace(/\{\{brokerPrice\}\}/g, '');
    result = result.replace(/\{brokerPrice\}/g, '');
  }

  // Replace both {{dims}} and {dims}
  const dimsValue = variables.dims || 'N/A';
  result = result.replace(/\{\{dims\}\}/g, dimsValue);
  result = result.replace(/\{dims\}/g, dimsValue);

  // Replace both {{miles}} and {miles}
  const milesValue = variables.miles !== undefined 
    ? (typeof variables.miles === 'number' ? variables.miles.toFixed(0) : variables.miles)
    : 'N/A';
  result = result.replace(/\{\{miles\}\}/g, milesValue);
  result = result.replace(/\{miles\}/g, milesValue);

  // Replace both {{eta}} and {eta}
  const etaValue = variables.eta || 'N/A';
  result = result.replace(/\{\{eta\}\}/g, etaValue);
  result = result.replace(/\{eta\}/g, etaValue);

  // Replace both {{mc}} and {mc}
  const mcValue = variables.mc || 'N/A';
  result = result.replace(/\{\{mc\}\}/g, mcValue);
  result = result.replace(/\{mc\}/g, mcValue);

  // Replace both {{vehicleInfo}} and {vehicleInfo}
  const vehicleInfoValue = variables.vehicleInfo || 'N/A';
  result = result.replace(/\{\{vehicleInfo\}\}/g, vehicleInfoValue);
  result = result.replace(/\{vehicleInfo\}/g, vehicleInfoValue);

  return result;
}
