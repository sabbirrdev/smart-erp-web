import { useEffect, useState } from 'react'
import { relationalStore, RelationalDbState } from './relationalStore'

export function useRelationalDb() {
  const [db, setDb] = useState<RelationalDbState>(relationalStore.getState())

  useEffect(() => {
    const unsub = relationalStore.subscribe(() => setDb(relationalStore.getState()))
    return () => {
      unsub()
    }
  }, [])

  return {
    ...db,
    syncFromApi: relationalStore.syncFromApi,
    addBuyer: relationalStore.addBuyer,
    addStyle: relationalStore.addStyle,
    addFactory: relationalStore.addFactory,
    addSupplier: relationalStore.addSupplier,
    addPort: relationalStore.addPort,
    addShippingLine: relationalStore.addShippingLine,
    addDepartment: relationalStore.addDepartment,
    updateBuyer: relationalStore.updateBuyer,
    updateStyle: relationalStore.updateStyle,
    updateFactory: relationalStore.updateFactory,
    updateSupplier: relationalStore.updateSupplier,
    updateDepartment: relationalStore.updateDepartment,
    updatePort: relationalStore.updatePort,
    updateShippingLine: relationalStore.updateShippingLine,
    deleteBuyer: relationalStore.deleteBuyer,
    deleteStyle: relationalStore.deleteStyle,
    deleteFactory: relationalStore.deleteFactory,
    deleteSupplier: relationalStore.deleteSupplier,
    deleteDepartment: relationalStore.deleteDepartment,
    deletePort: relationalStore.deletePort,
    deleteShippingLine: relationalStore.deleteShippingLine,
    getOptionsByType: relationalStore.getOptionsByType,
    saveMasterOption: relationalStore.saveMasterOption,
    deleteMasterOption: relationalStore.deleteMasterOption,
    getBuyer: relationalStore.getBuyer,
    getStyle: relationalStore.getStyle,
    getStylesByBuyer: relationalStore.getStylesByBuyer,
    getFactory: relationalStore.getFactory,
    getSupplier: relationalStore.getSupplier,
    getPort: relationalStore.getPort,
    getShippingLine: relationalStore.getShippingLine,
    getDepartment: relationalStore.getDepartment
  }
}
