/* A 2BHK flat. x runs left to right (west to east), z runs top to bottom (north to south), all in feet. */
window.HOUSE = {
  title: '2BHK in Baner, Pune', subtitle: 'Semi-furnished · 6th floor', price: '', contact: ['Your name', 'Your phone number'],
  style: 'realistic', time: 'day', format: '9:16', floorNumber: 6, entrance: 'decorated', estimated: true,
  rooms: [
    { id: 'living', name: 'Living & dining', type: 'living', x: 0, z: 0, w: 20, d: 13, floor: 'marble', wall: '#efe7da', accentWall: { side: 'E', color: '#8c9c88' }, curtain: '#e6d8c2',
      furniture: [
        { item: 'rug', x: 13.2, z: 5.2, w: 8, d: 6 }, { item: 'sofa', wall: 'N', at: 14, w: 6.6, color: '#c9bca8', accent: '#c9775a' }, { item: 'coffee_table', x: 13, z: 5.6 },
        { item: 'armchair', x: 9.6, z: 6.2, rot: 100, color: '#7d8d7a' }, { item: 'tv_unit', wall: 'S', at: 14, w: 6 }, { item: 'dining_set', x: 4, z: 4.3, w: 4.4, d: 2.8, seats: 4, accent: '#b98a6a' },
        { item: 'pendant', x: 4, z: 4.3 }, { item: 'ceiling_fan', x: 13, z: 6 }, { item: 'picture', wall: 'N', at: 14, w: 3.2, h: 2.2 }, { item: 'plant', x: 18.8, z: 1.2 }, { item: 'shoe_rack', wall: 'W', at: 11.2, w: 2.6 } ] },
    { id: 'kitchen', name: 'Kitchen', type: 'kitchen', x: -9, z: 0, w: 9, d: 9, floor: 'tile', wall: '#f3eee4',
      furniture: [ { item: 'kitchen_counter', wall: 'W', at: 4.5, w: 8.4, color: '#7f917a', top: '#2f2f31' }, { item: 'fridge', wall: 'N', at: 6.2 } ] },
    { id: 'passage', name: 'Passage', type: 'passage', x: 4, z: 13, w: 12, d: 4, floor: 'marble', wall: '#efe7da', furniture: [ { item: 'picture', wall: 'S', at: 6, w: 2.4, h: 1.8 } ] },
    { id: 'bed1', name: 'Master bedroom', type: 'bedroom', x: 16, z: 13, w: 12, d: 12, floor: 'wood', wall: '#ece4d8', accentWall: { side: 'S', color: '#5f7480' }, curtain: '#d8cbb6',
      furniture: [ { item: 'rug', x: 6.4, z: 7.6, w: 8, d: 6, color: '#d8cdbb' }, { item: 'bed', wall: 'S', at: 6.4, color: '#9c8468', accent: '#7f98a3' }, { item: 'nightstand', wall: 'S', at: 2.3 }, { item: 'nightstand', wall: 'S', at: 10.5 }, { item: 'wardrobe', wall: 'N', at: 7.6, w: 7.5, mirror: true }, { item: 'ceiling_fan', x: 6, z: 6 }, { item: 'ac', wall: 'W', at: 9 } ] },
    { id: 'bed2', name: 'Bedroom 2', type: 'bedroom', x: -7, z: 13, w: 11, d: 11, floor: 'wood', wall: '#eae6dc', accentWall: { side: 'W', color: '#c98f73' }, curtain: '#efe3d0',
      furniture: [ { item: 'bed', wall: 'W', at: 6, w: 5, d: 6.5, color: '#b08b66', accent: '#c9775a', wood: true }, { item: 'nightstand', wall: 'W', at: 2.4 }, { item: 'desk', wall: 'S', at: 8.6, w: 3.6 }, { item: 'wall_shelf', wall: 'N', at: 6 } ] },
    { id: 'bath', name: 'Bathroom', type: 'bathroom', x: 8, z: 17, w: 8, d: 6, floor: 'tile', wall: '#dfe4e0',
      furniture: [ { item: 'basin', wall: 'W', at: 2.6, w: 2.2 }, { item: 'toilet', wall: 'S', at: 3.6 }, { item: 'shower', x: 6.4, z: 4.5, w: 2.6, d: 2.6 }, { item: 'towel_rail', wall: 'N', at: 2.6 } ] },
    { id: 'balcony', name: 'Balcony', type: 'balcony', x: 20, z: 1, w: 5, d: 11, floor: 'terracotta', wall: '#e9dfd0', furniture: [ { item: 'outdoor_chair', x: 2.6, z: 8.8, rot: 200 }, { item: 'planter', wall: 'E', at: 5.5, w: 4 }, { item: 'plant', x: 3.9, z: 1.2 } ] },
  ],
  openings: [
    { type: 'main', room: 'living', side: 'N', at: 7.9 }, { type: 'open', room: 'living', side: 'W', at: 4.8, width: 4 }, { type: 'arch', room: 'living', side: 'S', at: 7.6, width: 3.6 },
    { type: 'glassdoor', room: 'living', side: 'E', at: 6.5, width: 6.5 }, { type: 'window', room: 'kitchen', side: 'N', at: 2.6, width: 3 }, { type: 'door', room: 'bed1', side: 'W', at: 2 }, { type: 'door', room: 'bed2', side: 'E', at: 2 },
    { type: 'door', room: 'bath', side: 'N', at: 5.6, width: 2.6 }, { type: 'window', room: 'bed1', side: 'E', at: 6, width: 5 }, { type: 'window', room: 'bed2', side: 'S', at: 4, width: 4 } ],
  tour: ['living', 'balcony', 'kitchen', 'bed1', 'bed2', 'bath'],
};
